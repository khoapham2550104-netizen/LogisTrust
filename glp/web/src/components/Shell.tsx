"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, download, errorMessage } from "@/lib/api";
import { useApp } from "@/lib/app";
import { monthLabel, vn } from "@/lib/fmt";
import { type LocalizedText, type Theme, useI18n } from "@/lib/i18n";
import { ChatWidget } from "./Chat";
import { Ico } from "./icons";
import { Button, cx, inputCls, LangSwitch, Loading, Notice } from "./ui";

const NAV: { group: [string, string]; items: [string, string, string, string][] }[] = [
  { group: ["Không gian làm việc", "Workspace"], items: [
    ["/", "Tổng quan", "Overview", "dashboard"], ["/import", "Nhập dữ liệu", "Data import", "upload"], ["/fleet", "Đội xe", "Fleet", "truck"],
    ["/operations", "Chuyến & nhiên liệu", "Trips & fuel", "route"], ["/quality", "Kiểm tra dữ liệu", "Check data", "shield"],
    ["/reports", "Tính & báo cáo", "Calculate & report", "report"], ["/readiness", "Thử xe điện", "Try electric vehicles", "bank"], ["/settings", "Cài đặt", "Settings", "settings"],
  ] },
  { group: ["Tham chiếu", "Reference"], items: [
    ["/methods", "Phương pháp & hệ số", "Methods & factors", "method"], ["/admin", "Quản trị hệ số", "Factor admin", "key"],
    ["/legal", "Tra cứu pháp lý", "Legal library", "scale"], ["/assistant", "Trợ lý", "Assistant", "chat"],
  ] },
];

export const ROLE_NAME: Record<string, [string, string]> = {
  OWNER: ["Chủ doanh nghiệp", "Owner"], ANALYST: ["Chuyên viên dữ liệu", "Data analyst"], VIEWER: ["Chỉ xem", "Viewer"], ADMIN: ["Quản trị hệ số", "Factor admin"],
};

type ShellProps = {
  title: string; eyebrow?: string; sub?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode;
  needsPeriod?: boolean; meta?: React.ReactNode; crumb?: string; hero?: React.ReactNode;
};

const SIDEBAR_KEY = "glp-sidebar";
const norm = (p: string) => (p.length > 1 ? p.replace(/\/$/, "") : p);

export function Shell({ title, eyebrow, sub, actions, children, needsPeriod, meta, crumb, hero }: ShellProps) {
  const { org, me, failed, period, periods } = useApp();
  const { translate, tr } = useI18n();
  const path = usePathname();
  const overview = norm(path) === "/";
  const here = NAV.flatMap((g) => g.items).find(([h]) => h === norm(path));
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const header = headerRef.current;
    const intro = introRef.current;
    if (!header || !intro || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(([entry]) => {
      header.toggleAttribute("data-scrolled", entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 72));
    }, { rootMargin: "-72px 0px 0px" });
    observer.observe(intro);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(SIDEBAR_KEY) === "1");
    } catch {}
  }, []);
  useEffect(() => setDrawer(false), [path]);
  useEffect(() => {
    if (!drawer) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [drawer]);
  function toggle() {
    setCollapsed((c) => {
      try {
        localStorage.setItem(SIDEBAR_KEY, c ? "0" : "1");
      } catch {}
      return !c;
    });
  }
  return (
    <div className="min-h-dvh">
      <a href="#main-content" className="no-print sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-60 focus:rounded-control focus:bg-surface focus:px-4 focus:py-3 focus:font-semibold">
        {translate("shell.skip-to-main-content")}
      </a>
      <header ref={headerRef} className="scene-header no-print sticky top-0 z-30 flex items-center">
        <div className="scene-frame flex min-w-0 items-center gap-1 px-2.5 sm:gap-3 sm:px-6 xl:px-8">
          <button onClick={() => setDrawer(true)} aria-label={translate("shell.open-menu")} aria-expanded={drawer} className="grid size-11 shrink-0 place-items-center rounded-control text-ink transition-colors hover:bg-page lg:hidden">
            <Ico name="menu" size={22} />
          </button>
          <button onClick={toggle} aria-label={collapsed ? translate("shell.expand-sidebar") : translate("shell.collapse-sidebar")} aria-pressed={collapsed}
            title={collapsed ? translate("shell.expand-sidebar") : translate("shell.collapse-sidebar")}
            className="hidden size-11 shrink-0 place-items-center rounded-control text-muted transition-colors hover:bg-page hover:text-ink lg:grid">
            <Ico name="panel" size={20} />
          </button>
          <Link href="/" aria-label="LogisTrust" className="font-display flex min-h-11 min-w-8 shrink-0 items-center gap-2 rounded-control font-extrabold tracking-tight text-ink no-underline sm:text-lg">
            <BrandMark /> <span className="hidden min-[420px]:inline">LogisTrust</span>
          </Link>
          <nav aria-label={translate("shell.breadcrumb")} className="flex min-w-0 flex-1 items-center text-sm text-muted">
            <span aria-hidden className="mx-2 hidden h-5 w-px shrink-0 bg-line sm:block" />
            <span className="sr-only sm:not-sr-only sm:truncate">{crumb ?? (here ? tr(here[1], here[2]) : title)}</span>
          </nav>
          <nav aria-label={translate("shell.workflow-shortcuts")} data-index={NAV[0].items.slice(4, 7).findIndex(([href]) => norm(path) === href)} className="motion-segments motion-segments-three hidden min-w-0 shrink-0 grid-cols-3 rounded-control p-0.5 xl:grid">
            {NAV[0].items.slice(4, 7).map(([href, vi, en]) => (
              <Link key={href} href={href} aria-current={norm(path) === href ? "page" : undefined} className="motion-segment inline-flex min-h-11 items-center justify-center rounded-control px-2 text-center text-sm font-medium no-underline">
                {tr(vi, en)}
              </Link>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            <LangSwitch />
            <SampleMenu />
            <span className="hidden h-7 w-px bg-line sm:block" />
            <UserMenu />
          </div>
        </div>
        <span className="motion-scroll-progress" aria-hidden="true" />
      </header>
      {drawer && (
        <div className="no-print fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={translate("shell.navigation-menu")}>
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <aside className="motion-drawer on-navy absolute inset-y-0 left-0 flex w-[min(288px,86vw)] flex-col overflow-y-auto bg-navy text-white shadow-float">
            <button onClick={() => setDrawer(false)} aria-label={translate("shell.close-menu")} className="absolute right-3 top-3 grid size-11 place-items-center rounded-control text-on-navy-muted transition-colors hover:bg-navy-2 hover:text-white">
              <Ico name="close" size={20} />
            </button>
            <SideContent compact={false} path={path} orgName={org?.legal_name} />
            <div className="border-t border-navy-line px-4 py-2"><LangSwitch className="text-ink" /></div>
          </aside>
        </div>
      )}

      <div className="scene-frame flex min-w-0 lg:pl-4 xl:pl-6">
        <aside aria-label={translate("shell.sidebar")} className={cx("scene-sidebar no-print on-navy sticky mt-4 hidden shrink-0 flex-col overflow-hidden rounded-panel border border-navy-line text-white lg:flex",
          collapsed ? "w-[72px]" : "w-[224px] xl:w-[232px]")}>
          <SideContent compact={collapsed} path={path} orgName={org?.legal_name} />
        </aside>
        <div className="min-w-0 flex-1">
          {me?.tester && <TesterBanner />}
          <main id="main-content" tabIndex={-1} data-overview={overview || undefined} className="scene-main mx-auto pb-24 pt-4 sm:pt-8">
            {hero ? (
              <>
                {(periods.length > 0 || actions) && (
                  <div className="overview-toolbar flex flex-wrap items-center justify-between gap-3 rounded-panel border border-line px-4 py-3 sm:px-5">
                    <span className="kicker">{eyebrow ?? title}</span>
                    <div className="motion-intro-actions flex min-w-0 max-w-full flex-wrap items-center gap-2">
                      {periods.length > 0 && <PeriodPicker />}
                      {actions}
                    </div>
                  </div>
                )}
                <div ref={introRef} className="overview-hero-slot min-w-0">{hero}</div>
              </>
            ) : (
              <div ref={introRef} className={cx("scene-intro flex flex-wrap items-end justify-between gap-x-6 gap-y-5", overview && "lg:flex-col lg:flex-nowrap lg:items-start lg:justify-center")}>
                <div className={cx("flex min-w-0 max-w-3xl flex-col gap-3", !overview && "flex-[1_1_420px]")}>
                  {eyebrow && <span className="kicker">{eyebrow}</span>}
                  <h1 className="scene-title motion-headline m-0 wrap-anywhere"><span>{title}</span></h1>
                  {sub && <p className={cx("motion-intro-copy m-0 max-w-[62ch] text-base font-medium leading-relaxed", overview ? "text-ink" : "text-muted")}>{sub}</p>}
                </div>
                {(periods.length > 0 || actions) && (
                  <div className="motion-intro-actions flex min-w-0 max-w-full flex-wrap items-center gap-2">
                    {periods.length > 0 && <PeriodPicker />}
                    {actions}
                  </div>
                )}
              </div>
            )}
            {me?.role === "VIEWER" && <Notice tone="info">{translate("shell.you-are-a-viewer-you")}</Notice>}
            {failed ? <Notice tone="bad">{translate("shell.cannot-reach-the-server-please")}</Notice>
              : !org ? <Loading />
                : needsPeriod && !period ? <EmptyData />
                  : children}
            {meta && <footer className="scene-footer mt-auto flex flex-wrap justify-between gap-2 rounded-b-panel px-4 py-3 text-[12.5px] text-muted">{meta}</footer>}
          </main>
        </div>
      </div>
      {norm(path) !== "/assistant" && <ChatWidget />}
    </div>
  );
}

function BrandMark() {
  return <span aria-hidden className="flex shrink-0 flex-col gap-[3px]"><i className="block h-[6px] w-5 rounded-[2px] bg-lime" /><i className="block h-[6px] w-5 rounded-[2px] bg-leaf" /><i className="block h-[6px] w-5 rounded-[2px] bg-teal" /></span>;
}

function SideContent({ compact, path, orgName }: { compact: boolean; path: string; orgName?: string }) {
  const { translate, tr } = useI18n();
  const org = orgName || translate("shell.unnamed-organization");
  return (
    <>
      <Link href="/" title="LogisTrust" className={cx("block shrink-0 pb-4 pt-5 text-white no-underline hover:text-white", compact ? "px-0" : "px-5")}>
        <span className={cx("flex items-center gap-2.5", compact && "justify-center")}>
          <BrandMark />
          {compact ? <span className="sr-only">LogisTrust</span> : <b className="font-display whitespace-nowrap text-[22px] font-extrabold tracking-tight">LogisTrust</b>}
        </span>
      </Link>
      <div aria-hidden className={cx("h-px shrink-0 bg-navy-line", compact ? "mx-4" : "mx-5")} />
      <nav aria-label={translate("shell.navigation")} className="flex flex-1 flex-col overflow-y-auto overflow-x-hidden px-3 pt-4">
        {NAV.map((g) => (
          <div key={g.group[0]} className="mb-3 flex flex-col gap-1">
            {compact ? <span aria-hidden className="mx-2 mb-1 h-px bg-navy-line" /> : <span className="px-3 pb-1 pt-2 text-xs font-medium text-on-navy-muted">{tr(...g.group)}</span>}
            {g.items.map(([href, vi, en, icon]) => {
              const active = norm(path) === href;
              const label = tr(vi, en);
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined} title={compact ? label : undefined}
                  className={cx("flex min-h-11 items-center gap-3 rounded-control border-s-2 py-2 text-sm leading-snug no-underline transition-colors", compact ? "justify-center pe-0" : "ps-3 pe-2",
                    active ? "border-lime bg-navy-2 font-bold text-white" : "border-transparent font-medium text-on-navy-muted hover:bg-navy-2 hover:text-white")}>
                  <span className={cx("shrink-0", active && "text-lime")}><Ico name={icon} /></span>
                  {compact ? <span className="sr-only">{label}</span> : <span className="min-w-0 wrap-anywhere">{label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      {!compact && (
        <div className="shrink-0 px-3 pb-3">
          <div className="border-t border-navy-line px-3 pt-3">
            <span className="mono-metric block text-xs font-semibold text-on-navy-muted">GLEC v3.3 / ISO 14083</span>
            <Link href="/methods" className="inline-flex min-h-11 items-center gap-2 text-xs font-bold text-lime no-underline hover:underline">
              {translate("shell.view-methodology")} <Ico name="external" size={13} />
            </Link>
          </div>
        </div>
      )}
      <div title={compact ? org : undefined} className={cx("flex shrink-0 items-center gap-3 border-t border-navy-line py-4", compact ? "justify-center px-0" : "px-5")}>
        <span className="shrink-0 text-white/80"><Ico name="building" size={20} /></span>
        {!compact && (
          <span className="min-w-0">
            <b className="block truncate text-[13.5px]">{org}</b>
            <span className="block text-xs text-on-navy-muted">{translate("shell.demo-workspace")}</span>
          </span>
        )}
      </div>
    </>
  );
}

function TesterBanner() {
  const { me, signedIn } = useApp();
  const { translate, tr } = useI18n();
  if (!me) return null;
  return (
    <div className="no-print flex flex-wrap items-center gap-x-3 gap-y-1 bg-lime-soft px-4 py-1.5 text-[13px] text-ink sm:px-8" role="status">
      <b className="rounded bg-lime px-2 py-1 text-xs font-semibold text-on-lime">{translate("shell.tester-mode")}</b>
      <span className="min-w-0">{translate("shell.role")} <b>{tr(...ROLE_NAME[me.role])}</b> · <span className="font-mono text-[12px]">{me.actor}</span></span>
      <button className="ml-auto font-semibold text-brand-ink underline" onClick={async () => signedIn(await api("/auth/logout", { method: "POST" }))}>{translate("shell.leave-tester-mode")}</button>
    </div>
  );
}

const ROLE_HINT: Record<string, [string, string]> = {
  OWNER: ["Toàn quyền trong tổ chức, phát hành báo cáo.", "Full access in the organization, publishes reports."],
  ANALYST: ["Nhập, xử lý ngoại lệ, tính toán; không phát hành.", "Imports, resolves exceptions, calculates; cannot publish."],
  VIEWER: ["Chỉ xem, không thay đổi dữ liệu.", "Read-only, cannot change data."],
  ADMIN: ["Quản trị hệ số (maker-checker). Cần mã Admin.", "Manages emission factors (maker-checker). Needs the admin code."],
};

/** Chọn giao diện (sáng/tối/hệ thống) và ngôn ngữ. Dùng trong menu người dùng và trang Cài đặt. */
export function PrefsControls({ compact }: { compact?: boolean }) {
  const { translate, tr, theme, setTheme } = useI18n();
  const themes: [Theme, string, string][] = [["light", "Sáng", "Light"], ["dark", "Tối", "Dark"], ["system", "Theo hệ thống", "System"]];
  return (
    <div className={cx("flex flex-col", compact ? "gap-2" : "gap-4")}>
      <div className="flex flex-col gap-1.5">
        <span className={cx("font-semibold", compact ? "text-[12.5px] text-muted" : "text-[14px]")}>{translate("shell.appearance")}</span>
        <div role="group" aria-label={translate("shell.appearance")} data-index={themes.findIndex(([k]) => k === theme)} className="motion-segments motion-segments-three grid grid-cols-3 rounded-control border border-line bg-page p-0.5">
          {themes.map(([k, vi, en]) => <button key={k} aria-pressed={theme === k} onClick={() => setTheme(k)} className="motion-segment min-h-11 min-w-0 rounded-control px-1 py-1 text-sm leading-snug wrap-anywhere">{tr(vi, en)}</button>)}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className={cx("font-semibold", compact ? "text-[12.5px] text-muted" : "text-[14px]")}>{translate("shell.language")}</span>
        <LangSwitch className="self-start" />
      </div>
    </div>
  );
}

function UserMenu() {
  const { me, signedIn } = useApp();
  const { translate, tr } = useI18n();
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState<any>(null);
  const [code, setCode] = useState("");
  const [askCode, setAskCode] = useState(false);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState<LocalizedText | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  useEffect(() => {
    if (open) api("/auth/me").then(setInfo).catch(() => {});
    else {
      setAskCode(false);
      setCode("");
      setErr(null);
    }
  }, [open]);
  async function login(role: string) {
    if (role === "ADMIN" && !askCode) return setAskCode(true);
    setBusy(role);
    setErr(null);
    try {
      signedIn(await api("/auth/tester", { json: { role, code: role === "ADMIN" ? code : "" } }));
      setOpen(false);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy("");
    }
  }
  const label = me ? (me.tester ? tr(...ROLE_NAME[me.role]) : translate("shell.guest")) : "…";
  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={translate("shell.user-preferences")} className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-2 transition-colors hover:bg-page">
        <span className={cx("grid size-8 place-items-center rounded-full", me?.tester ? "bg-lime text-on-lime" : "bg-page text-ink")}><Ico name="user" size={18} /></span>
        <span className="hidden flex-col text-left leading-tight sm:flex">
          <b className="text-[13.5px]">{label}</b>
          <span className="text-[12px] text-muted">{me?.tester ? translate("shell.tester-sign-in") : translate("shell.no-sign-in-needed")}</span>
        </span>
        <span className="hidden text-muted sm:inline"><Ico name="chevron" size={14} /></span>
      </button>
      {open && (
        <div role="region" aria-label={translate("shell.user-preferences")} className="motion-pop fixed inset-x-4 top-16 z-40 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-panel border border-line bg-surface p-2 shadow-float sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[344px]">
          <div className="px-2 pb-2 pt-1">
            <PrefsControls compact />
          </div>
          <div className="my-1.5 h-px bg-line" />
          <div className="px-2 pb-2 pt-1">
            <b className="block text-[14px]">{translate("shell.quick-sign-in-tester")}</b>
            <span className="text-[12.5px] text-muted">{translate("shell.keeps-the-current-data-and")}</span>
          </div>
          {info && !info.tester_login ? <p className="m-0 px-2 py-2 text-[13px] text-muted">{translate("shell.tester-sign-in-is-disabled")}</p> : (
            <div className="flex flex-col gap-1">
              {["OWNER", "ANALYST", "VIEWER", "ADMIN"].map((role) => ({ role, label: tr(...ROLE_NAME[role]) }))
                .map((r: any) => (
                  <button key={r.role} disabled={!!busy || (r.role === "ADMIN" && info && !info.admin_enabled)} onClick={() => login(r.role)}
                    className={cx("flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-page disabled:opacity-55", me?.tester && me.role === r.role && "bg-brand-soft")}>
                    <span className="mt-0.5 text-brand-ink">{r.role === "ADMIN" ? <Ico name="key" size={18} /> : <Ico name="user" size={18} />}</span>
                    <span className="min-w-0">
                      <b className="block text-[14px]">{busy === r.role ? translate("shell.signing-in") : r.label}</b>
                      <span className="block text-[12.5px] text-muted">{r.role === "ADMIN" && info && !info.admin_enabled ? translate("shell.no-admin-code-configured-on") : tr(...ROLE_HINT[r.role])}</span>
                    </span>
                  </button>
                ))}
              {askCode && (
                <form className="flex flex-col gap-2 rounded-lg bg-page p-2.5" onSubmit={(e) => (e.preventDefault(), login("ADMIN"))}>
                  <label className="text-[13px] font-semibold" htmlFor="admin-code">{translate("shell.admin-code")}</label>
                  <input id="admin-code" type="password" autoComplete="off" autoFocus value={code} onChange={(e) => setCode(e.target.value)} className={inputCls} placeholder={translate("shell.code-from-your-administrator")} />
                  <Button type="submit" busy={busy === "ADMIN"} disabled={!code.trim()}>{translate("shell.sign-in-as-admin")}</Button>
                  <span className="text-[12px] text-muted">{translate("shell.the-server-stores-only-a")}</span>
                </form>
              )}
            </div>
          )}
          {err && <p className="m-0 px-2 py-2 text-[13px] font-semibold text-bad">{tr(...err)}</p>}
          {me?.tester && (
            <>
              <div className="my-1.5 h-px bg-line" />
              <button className="flex min-h-11 w-full items-center gap-2 rounded-control px-3 py-2 text-left text-sm font-semibold hover:bg-page"
                onClick={async () => (signedIn(await api("/auth/logout", { method: "POST" })), setOpen(false))}>
                <Ico name="logout" size={18} /> {translate("shell.leave-tester-mode")}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function EmptyData() {
  const { translate } = useI18n();
  return (
    <div className="flex flex-col items-start gap-4 rounded-panel border border-line bg-surface p-6 sm:p-8">
      <h2 className="m-0 text-lg font-semibold tracking-tight">{translate("shell.no-data-yet")}</h2>
      <p className="m-0 max-w-[65ch] text-sm text-muted">{translate("shell.import-files-on-the-data")}</p>
      <Link href="/import" className="inline-flex min-h-11 items-center rounded-control bg-navy px-4 text-sm font-semibold text-white no-underline transition-colors hover:bg-navy-2">{translate("overview.import-data")}</Link>
    </div>
  );
}

function PeriodPicker() {
  const { periods, period, setPeriod } = useApp();
  const { translate } = useI18n();
  return (
    <label className="relative flex min-w-0 max-w-full items-center gap-2 text-sm font-medium">
      <span className="pointer-events-none absolute left-3 text-muted"><Ico name="calendar" /></span>
      <span className="sr-only">{translate("shell.reporting-period")}</span>
      <select value={period ?? ""} onChange={(e) => setPeriod(e.target.value)} className="min-h-11 min-w-0 max-w-full appearance-none rounded-control border border-[var(--app-hero-control,var(--color-control))] bg-surface ps-9 pe-9 text-base">
        {periods.map((p) => <option key={p.period} value={p.period}>{monthLabel(p.period)}</option>)}
      </select>
      <span className="pointer-events-none absolute right-2.5 text-muted"><Ico name="chevron" size={16} /></span>
    </label>
  );
}

function SampleMenu() {
  const { refresh, setPeriod } = useApp();
  const { translate, tr } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<LocalizedText | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  async function load(full: boolean) {
    setBusy(full ? "full" : "load");
    setMsg(null);
    try {
      const r: any = await api("/samples/load", { json: { full } });
      setPeriod(r.period);
      refresh();
      setOpen(false);
      router.push(full ? "/" : "/import");
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setBusy("");
    }
  }
  async function reset() {
    if (!window.confirm(translate("settings.start-a-new-empty-workspace"))) return;
    await api("/session/reset", { method: "POST" });
    window.location.href = "/";
  }
  const item = "flex w-full flex-col items-start rounded-lg px-3 py-2.5 text-left hover:bg-page disabled:opacity-60";
  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-h-11 min-w-11 items-center justify-center gap-1 whitespace-nowrap rounded-control border border-control bg-surface px-2 text-sm font-medium text-ink transition-colors hover:bg-page sm:gap-2 sm:px-3">
        <span className="sm:hidden"><Ico name="database" size={16} /></span><span className="sr-only sm:not-sr-only">{translate("settings.sample-data")}</span> <Ico name="chevron" size={14} />
      </button>
      {open && (
        <div className="motion-pop fixed inset-x-4 top-16 z-40 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-panel border border-line bg-surface p-2 shadow-float sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[344px]">
          <button className={item} disabled={!!busy} onClick={() => load(true)}>
            <b className="text-[14px]">{busy === "full" ? translate("overview.loading-and-calculating-6-periods") : translate("overview.load-sample-and-score")}</b>
            <span className="text-[12.5px] text-muted">{translate("shell.6-month-sample-fleet-import")}</span>
          </button>
          <button className={item} disabled={!!busy} onClick={() => load(false)}>
            <b className="text-[14px]">{busy === "load" ? translate("shell.loading") : translate("settings.load-sample-data-only")}</b>
            <span className="text-[12.5px] text-muted">{translate("shell.review-row-errors-and-exceptions")}</span>
          </button>
          <button className={item} disabled={!!busy} onClick={() => download("/samples.zip", "logistrust-du-lieu-mau.zip")}>
            <b className="text-[14px]">{translate("settings.download-sample-csvs-zip")}</b>
            <span className="text-[12.5px] text-muted">{translate("shell.to-try-uploading-files-by")}</span>
          </button>
          <div className="my-1 h-px bg-line" />
          <button className={item} onClick={reset}>
            <b className="text-[14px] text-bad">{translate("shell.new-empty-workspace")}</b>
          </button>
          {msg && <p className="m-0 px-3 py-2 text-[13px] font-semibold text-bad">{tr(...msg)}</p>}
        </div>
      )}
    </div>
  );
}

export function RunMeta({ r }: { r: any }) {
  const { translate } = useI18n();
  const est = r.results?.total?.estimated_share_pct ?? r.total?.estimated_share_pct;
  return (
    <>
      <span className="mono-metric text-[12.5px]">GLEC v3.3 / ISO 14083:2023 · {translate("shell.road")}, WTW · {translate("reports.run", r.id)} · {translate("reports.factor-set")} {r.factor_set_version}{r.uses_test_factors ? translate("shell.test-illustrative") : ""}</span>
      <span className="mono-metric text-[12.5px]">{translate("reports.completeness")} {r.dqi?.components?.completeness ? Math.round(Number(r.dqi.components.completeness)) : "—"}% · {translate("shell.estimated")} {est ? vn(est, 1) : 0}%</span>
    </>
  );
}
