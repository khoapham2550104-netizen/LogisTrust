"use client";
import Link from "next/link";
import { useState } from "react";
import { DqiBadge, SeverityBadge, StateBadge, Table, TierBadge } from "@/components/bits";
import { Shell } from "@/components/Shell";
import { Button, Card, cx, inputCls, Loading, Notice } from "@/components/ui";
import { api, errorText, errorMessage } from "@/lib/api";
import { documentName, qualityDescription, qualityGroups, qualityIssue, qualityLocation, type DocumentKind, type QualityItem } from "@/lib/plain";
import { useApp } from "@/lib/app";
import { monthLabel, vn } from "@/lib/fmt";
import { useApi } from "@/lib/hooks";
import { useI18n, type LocalizedText } from "@/lib/i18n";

const ACTION: Record<string, [string, string]> = {
  ACCEPT: ["Số liệu đúng, giữ nguyên", "Keep the verified figure"], ESTIMATE: ["Dùng số ước tính", "Use an estimate"],
  MARK_EMPTY: ["Xe chạy không hàng ở chặng này", "This leg carried no cargo"],
};
const SOURCE: Partial<Record<string, DocumentKind>> = {
  MASS_MISSING: "shipments", NEGATIVE_STOCK: "fuel", UNASSIGNED_FUEL: "fuel", UNASSIGNED_ELECTRICITY: "electricity",
  ROUTE_ESTIMATE: "trips", GPS_DISTANCE_GAP: "gps_points", GPS_SUSPECT: "gps_points", SUBCON_NO_INTENSITY: "subcontracted_transport",
};
const WEIGHTS: Record<string, number> = { completeness: 25, plausibility: 20, traceability: 20, timeliness: 10, reconciliation: 25 };
const DQI_LABEL: Record<string, [string, string]> = {
  completeness: ["Đủ thông tin", "Completeness"], plausibility: ["Số liệu hợp lý", "Plausibility"], traceability: ["Tìm được chứng từ gốc", "Traceability"],
  timeliness: ["Ghi đúng kỳ", "Timeliness"], reconciliation: ["Số liệu khớp nhau", "Reconciliation"],
};
type QualityData = {
  period: string; state: string; blockers: number; exceptions: QualityItem[];
  preview?: { dqi: { dqi: string; band: string; components: Record<string, number | string> } } | null;
  activities: { plate: string; tier?: string; quantity: string; unit: string; km: string; rate?: string; band?: [number, number] }[];
};

export default function QualityPage() {
  const { tr } = useI18n();
  return (
    <Shell eyebrow={tr("Bước 2", "Step 2")} needsPeriod title={tr("Kiểm tra dữ liệu", "Check data")}
      sub={tr("Xem đang thiếu hồ sơ nào, ở chuyến hoặc xe nào và cần làm gì trước khi tính khí thải.", "See which records are missing, the affected trip or vehicle, and what to do before calculating emissions.")}>
      <Inner />
    </Shell>
  );
}

function Inner() {
  const { period, tick, refresh } = useApp();
  const { translate, tr } = useI18n();
  const { data: q, error } = useApi<QualityData>(period ? `/periods/${period}/quality` : null, [tick]);
  const [filter, setFilter] = useState<"open" | "all">("open");
  if (error) return <Notice tone="bad">{errorText(error)}</Notice>;
  if (!q) return <Loading />;
  const open = q.exceptions.filter((e) => e.status === "OPEN");
  const list = filter === "open" ? open : q.exceptions;
  const notes = list.filter((e) => e.severity === "INFO");
  const toReview = list.filter((e) => e.severity !== "INFO");
  const dqi = q.preview?.dqi;
  return (
    <>
      <Card className="flex flex-wrap items-center justify-between gap-4 !p-5">
        <div className="flex flex-col gap-1">
          <span className="text-[13px] text-muted">{translate("quality.period")} {monthLabel(q.period)}</span>
          <span className="flex flex-wrap items-center gap-2"><StateBadge s={q.state} /> {q.blockers > 0 && <b className="text-bad">{tr(`Cần xử lý ${q.blockers} chỗ trước khi tính`, `${q.blockers} to fix before calculating`)}</b>}</span>
        </div>
        {q.state === "DATA_READY" ? <Link href="/reports" className="rounded-[10px] bg-brand px-4 py-2.5 font-semibold !text-white no-underline">{translate("quality.go-to-emission-calculation")}</Link>
          : <Link href="/import" className="font-semibold">{tr("Xem danh sách hồ sơ cần nhập", "See the import checklist")}</Link>}
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="m-0 text-[18px] font-bold">{tr("Tình trạng theo từng phần", "What to check by category")}</h2>
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-5">
          {Object.entries(qualityGroups).map(([group, name]) => {
            const items = open.filter((e) => qualityIssue(e.rule_code).group === group);
            const alerts = items.filter((e) => e.severity !== "INFO");
            const missing = alerts.filter((e) => qualityIssue(e.rule_code).missing).length;
            const review = alerts.length - missing;
            const info = items.length - alerts.length;
            return <li key={group} className="rounded-panel border border-line bg-surface p-4">
              <h3 className="m-0 text-sm font-semibold">{tr(name[0], name[1])}</h3>
              <div className="mt-2 space-y-1 text-sm text-muted">
                {missing > 0 && <p className="m-0 font-semibold text-ink">{tr(`Còn thiếu ở ${missing} chỗ`, `${missing} missing`)}</p>}
                {review > 0 && <p className="m-0 font-semibold text-ink">{tr(`Cần kiểm tra ${review} chỗ`, `${review} to check`)}</p>}
                {alerts.length === 0 && <p className="m-0">{tr("Chưa thấy chỗ cần xử lý", "Nothing to fix so far")}</p>}
                {info > 0 && <p className="m-0">{tr(`${info} ghi chú`, `${info} informational`)}</p>}
              </div>
            </li>;
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="m-0 text-[18px] font-bold">{tr("Hồ sơ cần xem", "Records to review")}</h2>
          <div data-index={filter === "open" ? 0 : 1} className="motion-segments inline-grid grid-cols-2 rounded-full border border-line bg-surface p-0.5 text-[13px] font-semibold">
            {(["open", "all"] as const).map((k) => (
              <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k} className="motion-segment min-h-11 rounded-full px-3 py-1.5">
                {k === "open" ? tr(`Cần xem (${open.length})`, `To review (${open.length})`) : tr(`Tất cả (${q.exceptions.length})`, `All (${q.exceptions.length})`)}
              </button>
            ))}
          </div>
        </div>
        {toReview.length === 0 && <Notice tone="ok">{tr("Chưa có mục cần xử lý trong danh sách này.", "There are no items to fix in this list.")}</Notice>}
        {toReview.map((e) => <ExceptionCard key={e.id} e={e} onDone={refresh} />)}
        {notes.length > 0 && (
          <details className="rounded-panel border border-line bg-surface p-4">
            <summary className="cursor-pointer text-sm font-semibold">{tr(`${notes.length} ghi chú để bạn biết`, `${notes.length} informational notes`)}</summary>
            <div className="mt-3 flex flex-col gap-3">{notes.map((e) => <ExceptionCard key={e.id} e={e} onDone={refresh} />)}</div>
          </details>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Card className="flex flex-col gap-3 !p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="m-0 text-[17px] font-bold">{tr("Điểm chất lượng dữ liệu", "Data quality score")}</h2>
            <DqiBadge dqi={dqi} />
          </div>
          {!dqi?.dqi ? <p className="m-0 text-[14px] text-muted">{translate("quality.not-available-yet-needs-at")}</p> : (
            <>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {Object.keys(WEIGHTS).map((k) => (
                  <li key={k} className="grid grid-cols-[minmax(84px,110px)_minmax(0,1fr)_44px] items-center gap-3 text-[14px]">
                    <span>{tr(...DQI_LABEL[k])} <span className="text-[12px] text-muted">×{WEIGHTS[k]}</span></span>
                    <span className="h-2.5 rounded-full bg-brand-soft"><span className="block h-full rounded-full bg-leaf" style={{ width: `${dqi.components[k]}%` }} /></span>
                    <b className="text-right tabular-nums">{vn(dqi.components[k])}</b>
                  </li>
                ))}
              </ul>
              <details className="text-[13px] text-muted">
                <summary className="cursor-pointer font-semibold">{tr("Cách chấm điểm", "How scoring works")}</summary>
                <p className="mt-2 mb-0 leading-relaxed">{translate("quality.dqi-0-25-completeness-0")}</p>
              </details>
            </>
          )}
        </Card>
        <Card className="flex flex-col gap-3 !p-5">
          <h2 className="m-0 text-[17px] font-bold">{translate("quality.activity-records-by-vehicle")}</h2>
          <Table head={[translate("operations.vehicle"), tr("Cách lấy số liệu", "Source of figures"), translate("operations.quantity"), "km", translate("operations.rate"), tr("Khoảng tham chiếu", "Reference range")]}>
            {q.activities.map((a) => {
              const out = a.band && a.rate && (Number(a.rate) < a.band[0] || Number(a.rate) > a.band[1]);
              return (
                <tr key={a.plate}>
                  <td className="whitespace-nowrap font-semibold">{a.plate}</td><td><TierBadge tier={a.tier} /></td><td className="whitespace-nowrap">{vn(a.quantity)} {a.unit}</td><td>{vn(a.km, 0)}</td>
                  <td className={cx("whitespace-nowrap", out && "font-semibold text-bad")}>{a.rate ? `${vn(a.rate)} ${a.unit}/100 km` : "—"}{out ? tr(" · Bất thường", " · Unusual") : ""}</td>
                  <td className="whitespace-nowrap text-muted">{a.band ? `${a.band[0]}–${a.band[1]}` : "—"}</td>
                </tr>
              );
            })}
          </Table>
        </Card>
      </div>

    </>
  );
}

function ExceptionCard({ e, onDone }: { e: QualityItem; onDone: () => void }) {
  const { tr, lang } = useI18n();
  const [action, setAction] = useState(e.actions[0] ?? "");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<LocalizedText | null>(null);
  const copy = qualityIssue(e.rule_code);
  const open = e.status === "OPEN";
  const confirmed = e.resolution ? ACTION[e.resolution] : undefined;
  const source = e.rule_code === "NO_ACTIVITY" ? (e.message.includes("lượng điện") ? "electricity" : "fuel") : SOURCE[e.rule_code];
  async function resolve(ev: React.FormEvent) {
    ev.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await api(`/quality/exceptions/${e.id}/resolve`, { json: { action, reason } });
      onDone();
    } catch (x) {
      setErr(errorMessage(x));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card className={cx("flex flex-col gap-2 !p-4", e.status === "OPEN" && e.severity === "HIGH" && "border-bad-line")}>
      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge s={e.severity} />
        <b>{tr(...copy.title)}</b>
        {!open && <span className="ml-auto"><StateBadge s={e.status} /></span>}
      </div>
      <p className="m-0 break-words text-sm font-medium text-muted">{qualityLocation(e.target, lang)}</p>
      <p className="m-0 text-sm leading-relaxed">{qualityDescription(e, lang)}</p>
      {open && <p className="m-0 text-sm leading-relaxed"><b>{tr("Cách bổ sung hoặc kiểm tra", "What to do")}</b> · {tr(...copy.next)}</p>}
      {open && source && <Link href={`/import#import-${source}`} className="w-fit text-sm font-semibold">{tr("Mở mục nhập", "Open import section")} · {documentName(source, lang)}</Link>}
      {!open && <p className="m-0 text-sm text-muted">{confirmed && <>{tr(...confirmed)}. </>}{e.reason && <>{tr("Lý do", "Reason")} · {e.reason}</>}</p>}
      {open && e.actions.length > 0 && (
        <form onSubmit={resolve} className="flex flex-wrap items-end gap-3">
          <label className="flex max-w-full flex-col gap-1 text-sm font-medium">
            {tr("Chọn cách xử lý", "Choose what to do")}
            <select value={action} onChange={(x) => setAction(x.target.value)} className={cx(inputCls, "min-w-0 max-w-full")}>
              {e.actions.map((a) => <option key={a} value={a}>{ACTION[a] ? tr(...ACTION[a]) : tr("Phương án khác", "Other option")}</option>)}
            </select>
          </label>
          <label className="flex min-w-0 flex-[1_1_220px] flex-col gap-1 text-sm font-medium">
            {tr("Ghi chú lý do", "Reason")}
            <input value={reason} onChange={(x) => setReason(x.target.value)} className={inputCls} placeholder={tr("Nhập ít nhất 5 ký tự", "Enter at least 5 characters")} />
          </label>
          <Button type="submit" busy={busy} disabled={reason.trim().length < 5}>{tr("Xác nhận", "Confirm")}</Button>
          {err && <span className="w-full text-[13px] font-semibold text-bad">{tr(...err)}</span>}
        </form>
      )}
    </Card>
  );
}
