"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { useState } from "react";
import { DqiTrajectoryCard } from "@/components/DqiTrajectoryCard";
import { Ico } from "@/components/icons";
import { RunMeta, Shell } from "@/components/Shell";
import { TestNotice } from "@/components/bits";
import { Button, Card, cx, LinkButton, Loading, Notice } from "@/components/ui";
import { api, download, errorText, errorMessage } from "@/lib/api";
import { useApp } from "@/lib/app";
import type { ApiCalculationRun } from "@/lib/dqi";
import { monthShort, vn } from "@/lib/fmt";
import { useI18n, type LocalizedText } from "@/lib/i18n";
import { useApi } from "@/lib/hooks";

export default function Home() {
  const { org, period, tick } = useApp();
  const { translate, tr } = useI18n();
  const { data: d, error } = useApi<any>(org ? "/dashboard" : null, [tick]);
  const { data: allRuns, error: runsError } = useApi<ApiCalculationRun[]>(org ? "/calculation-runs" : null, [tick]);
  const runId = d?.trend.find((t: any) => t.period === period)?.run_id ?? d?.latest?.id ?? null;
  const { data: run } = useApi<any>(runId ? `/calculation-runs/${runId}` : null, [tick]);
  const { data: reports } = useApi<any[]>(run ? `/reports?period=${run.period}` : null, [tick]);
  const report = reports?.find((r) => r.status !== "SUPERSEDED");
  const [msg, setMsg] = useState<LocalizedText | null>(null);
  const exportBtn = (
    <button disabled={!report} title={report ? translate("overview.download-this-period-s-pdf") : translate("overview.no-report-for-this-period")}
      onClick={() => report && download(`/reports/${report.id}/export?format=pdf`, "bao-cao.pdf").catch((e) => setMsg(errorMessage(e)))}
      className="motion-action motion-magnetic min-h-11 rounded-control border border-[var(--app-hero-control,var(--color-control))] bg-navy px-4 text-sm font-bold text-white hover:bg-navy-2">
      {translate("overview.export-report")}
    </button>
  );
  return (
    <Shell
      eyebrow={translate("overview.operations-overview")}
      title={run ? tr("Kết quả vận hành", "Fleet results") : translate("overview.your-fleet-at-a-glance")}
      crumb={translate("overview.overview")}
      actions={run ? exportBtn : undefined}
      hero={<DqiTrajectoryCard runs={allRuns} runsError={runsError} org={d?.org ?? org} activeRunId={run?.id ?? runId ?? null} />}
    >
      {error ? <Notice tone="bad">{errorText(error)}</Notice>
        : !d ? <Loading />
          : !d.latest ? <Onboarding counts={d.counts} />
            : !run ? <Loading />
              : <Dashboard d={d} run={run} report={report} />}
      {msg && <Notice tone="bad">{tr(...msg)}</Notice>}
    </Shell>
  );
}

function Onboarding({ counts }: { counts: any }) {
  const { refresh, setPeriod } = useApp();
  const { translate, tr } = useI18n();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<LocalizedText | null>(null);
  const hasData = counts.vehicles + counts.legs > 0;
  async function sample() {
    setBusy(true);
    setErr(null);
    try {
      const r: any = await api("/samples/load", { json: { full: true } });
      setPeriod(r.period);
      refresh();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  const steps = [
    ["upload", translate("overview.import-data"), translate("overview.fleet-trips-waybills-fuel-charging")],
    ["shield", tr("Kiểm tra dữ liệu", "Check data"), tr("Xem hồ sơ còn thiếu và cách bổ sung.", "See which records are missing and how to complete them.")],
    ["report", tr("Tính & báo cáo", "Calculate & report"), tr("Tính khí thải từ nhiên liệu và điện đã dùng.", "Calculate emissions from fuel and electricity used.")],
    ["bank", tr("Thử xe điện", "Try electric vehicles"), tr("So sánh phương án đổi xe và chuẩn bị hồ sơ ngân hàng.", "Compare replacement vehicles and prepare a bank dossier.")],
  ];
  return (
    <>
      <Card className="scene-hero-panel flex h-full flex-col gap-6 sm:p-6">
        <div className="flex flex-col gap-2">
          <span className="kicker">{translate("overview.operations-overview")}</span>
          <h2 className="display-heading m-0 text-xl sm:text-2xl">{hasData ? translate("overview.data-imported-not-calculated-yet") : translate("overview.start-with-your-fleet-data")}</h2>
          <p className="m-0 max-w-[60ch] text-sm font-medium leading-relaxed text-muted">{hasData ? tr("Mở Kiểm tra dữ liệu để xem chỗ cần bổ sung trước khi tính khí thải.", "Open Check data to see what needs attention before calculating emissions.") : translate("overview.import-your-data-or-load")}</p>
        </div>
        <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
          {steps.map(([icon, t, s], i) => (
            <li key={t} className="flex gap-3 rounded-control bg-page p-4">
              <span className="mt-0.5 text-teal-dark"><Ico name={icon} /></span>
              <span className="min-w-0"><b className="block text-sm font-bold">{i + 1}. {t}</b><span className="text-sm font-medium leading-relaxed text-muted">{s}</span></span>
            </li>
          ))}
        </ol>
        <div className="mt-auto flex flex-wrap gap-3 pt-2">
          {!hasData && <Button onClick={sample} disabled={busy}>{busy ? translate("overview.loading-and-calculating-6-periods") : translate("overview.load-sample-and-score")}</Button>}
          <LinkButton href={hasData ? "/quality" : "/import"} variant={hasData ? "primary" : "secondary"}>
            {hasData ? tr("Kiểm tra dữ liệu", "Check data") : translate("overview.import-your-data")}
          </LinkButton>
        </div>
        {err && <Notice tone="bad">{tr(...err)}</Notice>}
      </Card>
      <GreenCard checks={null} />
    </>
  );
}

function Kpi({ label, value, unit, sub, subTone }: { label: string; value: string; unit: string; sub: string; subTone?: "ok" }) {
  return (
    <section className="scene-panel motion-sheen motion-reveal flex min-w-0 flex-col gap-3 rounded-panel border border-line p-4 sm:p-6">
      <span className="text-sm font-semibold text-muted">{label}</span>
      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1"><b className="display-kpi text-3xl text-[var(--color-display-ink)] wrap-anywhere">{value}</b><span className="mono-metric text-sm font-semibold text-muted">{unit}</span></span>
      <span className={cx("text-xs font-medium leading-relaxed", subTone === "ok" ? "font-semibold text-brand-ink" : "text-muted")}>{sub}</span>
    </section>
  );
}

function Dashboard({ d, run, report }: { d: any; run: any; report?: any }) {
  const { translate, tr } = useI18n();
  const t = run.results.total;
  const kgv = Number(t.kgco2e);
  const big = kgv >= 1000;
  const dq = run.dqi;
  const comp = dq?.components ?? {};
  const checks = [
    { ok: !!dq?.dqi && Number(dq.dqi) >= 80, text: dq?.dqi ? tr(`Điểm chất lượng dữ liệu ${vn(dq.dqi)}/100. Cần ít nhất 80 để phát hành.`, `Data quality score ${vn(dq.dqi)}/100. Publishing requires at least 80.`) : tr("Chưa có điểm chất lượng dữ liệu", "Data quality has not been scored yet") },
    { ok: !!report, text: report ? translate("overview.emission-baseline-and-report-ready") : translate("overview.no-report-for-this-period") },
    { ok: d.counts.imports > 0, text: d.counts.imports > 0 ? tr("Đã có tệp chứng từ gốc", "Source files available") : tr("Chưa có tệp chứng từ gốc", "No source files yet") },
    { ok: !run.uses_test_factors, text: run.uses_test_factors ? tr("Cần hệ số khí thải thực tế đã được duyệt", "Approved real emission factors needed") : translate("overview.approved-emission-factors") },
  ];
  return (
    <>
      <TestNotice show={run.uses_test_factors} />
      <GreenCard checks={checks} />
      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 xl:gap-6">
        <Kpi label={tr("Tổng khí thải quy đổi", "Total emissions")} value={big ? vn(kgv / 1000, 1) : vn(kgv, 0)} unit={big ? translate("overview.t-co2e") : "kg CO₂e"} sub={tr("Tính cả khâu sản xuất nhiên liệu và điện", "Includes fuel and electricity production")} />
        <Kpi label={tr("Chất lượng dữ liệu", "Data quality")} value={dq?.dqi ? vn(dq.dqi, 1) : "—"} unit="/ 100" subTone="ok"
          sub={translate("overview.completeness-estimated", vn(comp.completeness, 0), vn(t.estimated_share_pct, 1))} />
        <Kpi label={tr("Hàng đã chở theo quãng đường", "Freight moved over distance")} value={vn(t.tkm, 0)} unit={tr("tấn × km", "tonnes × km")}
          sub={translate("overview.trips-vehicles-km", run.results.by_trip.length, run.results.by_vehicle.length, vn(t.vehicle_km, 0))} />
      </div>
      <Trend trend={d.trend} period={run.period} />
      <Trips run={run} />
      <details className="rounded-panel border border-line bg-surface p-4">
        <summary className="cursor-pointer text-sm font-semibold">{tr("Chi tiết phương pháp và lần tính", "Method and calculation details")}</summary>
        <div className="mt-3"><RunMeta r={run} /></div>
      </details>
    </>
  );
}

function GreenCard({ checks }: { checks: { ok: boolean; text: string }[] | null }) {
  const { translate } = useI18n();
  const n = checks?.filter((c) => c.ok).length ?? 0;
  const level = !checks ? translate("overview.not-yet") : n === 4 ? translate("overview.high") : n === 3 ? translate("overview.good") : n === 2 ? translate("overview.medium") : translate("overview.low");
  const good = n >= 3;
  return (
    <section className={cx("scene-summary motion-sheen on-navy flex h-full min-w-0 flex-col gap-4 rounded-panel border border-navy-line p-4 text-white sm:p-6", checks && "scene-hero-panel")}>
      <p className="kicker m-0">{translate("overview.green-finance")}</p>
      <div>
        <h2 className="display-heading m-0 text-lg leading-snug sm:text-xl">{translate("overview.financing-dossier-readiness")}</h2>
        <b className={cx("font-display mt-1.5 block text-3xl font-black leading-[1.2] tracking-[-0.02em] wrap-anywhere sm:text-4xl", good ? "text-[var(--color-display-accent)]" : "text-[var(--color-display-warn)]")}>{level}</b>
      </div>
      <p className="m-0 text-sm font-medium leading-relaxed text-on-navy-muted">
        {checks ? translate("overview.how-prepared-your-operating-data") : translate("overview.readiness-is-assessed-once-there")}
      </p>
      {checks && (
        <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm font-medium">
          {checks.map((c) => (
            <li key={c.text} className="flex items-start gap-2.5">
              <span className={cx("mt-1 shrink-0", c.ok ? "text-lime" : "text-on-navy-muted")}><Ico name={c.ok ? "check" : "circle"} size={16} /></span>
              <span className={c.ok ? "text-white" : "text-on-navy-muted"}>{c.text}</span>
            </li>
          ))}
        </ul>
      )}
      <Link href="/readiness" className="motion-action motion-magnetic mt-auto flex min-h-11 items-center justify-between gap-2 rounded-control border border-lime px-3 py-2 text-sm font-bold text-lime no-underline hover:bg-navy-2">
        {translate("overview.open-green-finance-dossier")} <Ico name="arrow" />
      </Link>
      <p className="m-0 text-xs font-medium leading-relaxed text-on-navy-muted">{translate("overview.reflects-data-readiness-only-banks")}</p>
    </section>
  );
}

function Trend({ trend, period }: { trend: any[]; period: string }) {
  const { translate } = useI18n();
  const rows = trend.slice(-6).map((x) => ({ p: x.period, t: Number(x.kgco2e) / 1000 }));
  const max = Math.max(...rows.map((r) => r.t), 0);
  const step = max > 40 ? 20 : max > 8 ? 5 : max > 4 ? 2 : 1;
  const top = Math.max(step, Math.ceil(max / step) * step);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => top - i * step);
  const i = rows.findIndex((r) => r.p === period);
  const prev = i > 0 ? rows[i - 1] : null;
  const delta = prev && prev.t ? ((rows[i].t - prev.t) / prev.t) * 100 : null;
  return (
    <Card className="motion-reveal flex flex-col gap-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="scene-section-title m-0 text-xl font-semibold tracking-tight sm:text-3xl">{translate("overview.emission-trend")}</h2>
          <span className="text-[13px] text-muted">{translate("overview.monthly-total-t-co2e")}</span>
        </div>
        {delta !== null && (
          <span className={cx("mono-metric rounded-full px-3 py-1 text-[12.5px] font-bold", delta <= 0 ? "bg-brand-soft text-brand-ink" : "bg-warn-soft text-warn")}>
            {delta > 0 ? "+" : "−"}{vn(Math.abs(delta), 1)}% {translate("overview.vs", Number(prev!.p.split("-")[1]), monthShort(prev!.p))}
          </span>
        )}
      </div>
      {rows.length < 2 ? <p className="m-0 text-[14px] text-muted">{translate("overview.at-least-two-calculated-periods")}</p> : (
        <><ul className="sr-only" aria-label={translate("overview.monthly-emissions")}>
          {rows.map((r) => <li key={r.p}>{monthShort(r.p)}: {vn(r.t, 2)} {translate("overview.t-co2e")}</li>)}
        </ul><div aria-hidden className="scene-chart grid grid-cols-[24px_minmax(0,1fr)] gap-x-2 sm:grid-cols-[32px_minmax(0,1fr)]">
          <div className="relative h-[190px]">
            {ticks.map((v, k) => <span key={v} className="absolute right-0 -translate-y-1/2 text-[11.5px] text-muted" style={{ top: `${(100 * k) / (ticks.length - 1)}%` }}>{vn(v, 0)}</span>)}
          </div>
          <div className="relative h-[190px] border-b border-line">
            {ticks.map((v, k) => <span key={v} className="absolute inset-x-0 border-t border-dashed border-line" style={{ top: `${(100 * k) / (ticks.length - 1)}%` }} />)}
            <div className="absolute inset-0 flex items-end justify-around gap-1 px-1 sm:gap-3 sm:px-2">
              {rows.map((r) => {
                const sel = r.p === period;
                return (
                  <div key={r.p} className="flex h-full w-full min-w-0 max-w-16 flex-col items-center justify-end">
                    {sel && <b className="mb-1 text-[12.5px] text-brand-ink tabular-nums">{vn(r.t, 2)}</b>}
                    <div title={`${monthShort(r.p)}: ${vn(r.t, 2)} ${translate("overview.t-co2e")}`} className={cx("chart-bar w-full rounded-t-sm", sel ? "bg-leaf" : "bg-bar")} style={{ height: `${(100 * r.t) / top}%` }} />
                  </div>
                );
              })}
            </div>
          </div>
          <span />
          <div className="flex justify-around gap-1 px-1 pt-2 sm:gap-3 sm:px-2">
            {rows.map((r) => <span key={r.p} className={cx("w-full max-w-[64px] text-center text-[12px]", r.p === period ? "font-semibold text-ink" : "text-muted")}>{monthShort(r.p)}</span>)}
          </div>
        </div></>
      )}
    </Card>
  );
}

const SRC: Record<string, [string, string]> = { GPS: ["GPS", "GPS"], ODO: ["Odometer", "Odometer"], MAP: ["Bản đồ", "Map"], MANUAL: ["Nhập tay", "Manual"] };

function Trips({ run }: { run: any }) {
  const { translate, tr } = useI18n();
  const snap = run.snapshot;
  const act = Object.fromEntries(snap.activities.map((a: any) => [a.plate, a]));
  const flagged = (snap.exceptions as any[]).filter((e) => e.rule !== "SPECIAL_CARGO").map((e) => e.target as string);
  const rows = run.results.by_trip.slice(0, 6).map((t: any) => {
    const a = act[t.plate];
    const fuel = !a ? translate("overview.no-data") : a.tier === "EST" ? translate("overview.estimate") : a.tier === "B" ? translate("overview.verified-rate") : a.energy === "ELECTRICITY" ? translate("overview.electricity") : translate("overview.fuel");
    const review = t.distance_sources.some((s: string) => s === "MAP" || s === "MANUAL") || a?.tier === "EST" || a?.plausible === false
      || flagged.some((f) => f.startsWith(`Chuyến ${t.trip_ref} `) || f === `Xe ${t.plate}`);
    return { ...t, source: `${t.distance_sources.map((s: string) => (SRC[s] ? tr(...SRC[s]) : s)).join(", ")} + ${fuel}`, review };
  });
  return (
    <Card className="motion-reveal flex flex-col gap-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="scene-section-title m-0 text-xl font-semibold tracking-tight sm:text-3xl">{translate("overview.recent-trips")}</h2>
        <Link href="/operations" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold no-underline hover:underline">{translate("overview.view-all-trips")} <Ico name="arrow" size={15} /></Link>
      </div>
      <div role="region" aria-label={translate("overview.recent-trips-table")} tabIndex={0} className="data-scroll min-w-0 overflow-x-auto rounded-control">
        <table className="w-full min-w-[768px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-page text-xs text-muted">
              {[translate("overview.trip-vehicle"), translate("overview.route"), translate("overview.distance"), tr("Hàng đã chở (tấn × km)", "Freight moved (tonnes × km)"), tr("Khí thải (kg CO₂e)", "Emissions (kg CO₂e)"), translate("overview.data-source"), translate("admin.status")].map((h) => <th key={h} scope="col" className="px-3 py-3 font-semibold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((t: any) => (
              <tr key={t.trip_ref} className="border-t border-line">
                <td className="px-3 py-3"><b className="text-brand-ink">{t.trip_ref}</b><span className="block text-[12px] text-muted">{t.plate}</span></td>
                <td className="px-3 py-3">{t.route || "—"}</td>
                <td className="mono-metric px-3 py-3">{vn(t.km, 0)} km</td>
                <td className="mono-metric px-3 py-3">{vn(t.tkm, 0)}</td>
                <td className="mono-metric px-3 py-3">{vn(t.kgco2e, 1)} kg</td>
                <td className="px-3 py-3">{t.source}</td>
                <td className="px-3 py-3">
                  <span className={cx("rounded-full px-2.5 py-1 text-[12.5px] font-semibold", t.review ? "bg-warn-soft text-warn" : "bg-brand-soft text-brand-ink")}>{t.review ? translate("overview.review") : translate("overview.matched")}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
