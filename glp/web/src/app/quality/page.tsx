"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { useState } from "react";
import { DqiBadge, SeverityBadge, StateBadge, Table, TierBadge } from "@/components/bits";
import { Shell } from "@/components/Shell";
import { Button, Card, cx, inputCls, Loading, Notice } from "@/components/ui";
import { api, errorText, errorMessage } from "@/lib/api";
import { exceptionDetail, exceptionTarget, RULE_EN } from "@/lib/display";
import { useApp } from "@/lib/app";
import { monthLabel, vn } from "@/lib/fmt";
import { useApi } from "@/lib/hooks";
import { useI18n, type LocalizedText } from "@/lib/i18n";

const ACTION: Record<string, [string, string]> = {
  ACCEPT: ["Chấp nhận giá trị (đã kiểm tra)", "Accept value (checked)"], ESTIMATE: ["Dùng ước tính có nhãn ESTIMATED", "Use an estimate labelled ESTIMATED"],
  MARK_EMPTY: ["Xác nhận leg chạy rỗng", "Confirm empty leg"],
};
const WEIGHTS: Record<string, number> = { completeness: 25, plausibility: 20, traceability: 20, timeliness: 10, reconciliation: 25 };
const DQI_LABEL: Record<string, [string, string]> = {
  completeness: ["Đầy đủ", "Completeness"], plausibility: ["Hợp lý", "Plausibility"], traceability: ["Truy xuất", "Traceability"],
  timeliness: ["Kịp thời", "Timeliness"], reconciliation: ["Đối soát", "Reconciliation"],
};
export default function QualityPage() {
  const { translate } = useI18n();
  return (
    <Shell eyebrow={translate("quality.step-2-quality-scoring")} needsPeriod title={translate("quality.data-quality")}
      sub={translate("quality.exception-queue-and-data-quality")}>
      <Inner />
    </Shell>
  );
}

function Inner() {
  const { period, tick, refresh } = useApp();
  const { translate, tr } = useI18n();
  const { data: q, error } = useApi<any>(period ? `/periods/${period}/quality` : null, [tick]);
  const [filter, setFilter] = useState<"open" | "all">("open");
  if (error) return <Notice tone="bad">{errorText(error)}</Notice>;
  if (!q) return <Loading />;
  const list = q.exceptions.filter((e: any) => filter === "all" || e.status === "OPEN");
  const dqi = q.preview?.dqi;
  return (
    <>
      <Card className="flex flex-wrap items-center justify-between gap-4 !p-5">
        <div className="flex flex-col gap-1">
          <span className="text-[13px] text-muted">{translate("quality.period")} {monthLabel(q.period)}</span>
          <span className="flex flex-wrap items-center gap-2"><StateBadge s={q.state} /> {q.blockers > 0 && <b className="text-bad">{translate("quality.exceptions-block-calculation", q.blockers)}</b>}</span>
        </div>
        {q.state === "DATA_READY" ? <Link href="/reports" className="rounded-[10px] bg-brand px-4 py-2.5 font-semibold !text-white no-underline">{translate("quality.go-to-emission-calculation")}</Link>
          : <span className="text-[14px] text-muted">{translate("quality.resolve-the-critical-exceptions-below")}</span>}
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Card className="flex flex-col gap-3 !p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="m-0 text-[17px] font-bold">{translate("quality.dqi-preview")}</h2>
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
              <p className="m-0 text-[12.5px] leading-relaxed text-muted">
                {translate("quality.dqi-0-25-completeness-0")}
              </p>
            </>
          )}
        </Card>
        <Card className="flex flex-col gap-3 !p-5">
          <h2 className="m-0 text-[17px] font-bold">{translate("quality.activity-records-by-vehicle")}</h2>
          <Table head={[translate("operations.vehicle"), translate("operations.tier"), translate("operations.quantity"), "km", translate("operations.rate"), translate("quality.type-band")]}>
            {q.activities.map((a: any) => {
              const out = a.band && a.rate && (Number(a.rate) < a.band[0] || Number(a.rate) > a.band[1]);
              return (
                <tr key={a.plate}>
                  <td className="whitespace-nowrap font-semibold">{a.plate}</td><td><TierBadge tier={a.tier} /></td><td className="whitespace-nowrap">{vn(a.quantity)} {a.unit}</td><td>{vn(a.km, 0)}</td>
                  <td className={cx("whitespace-nowrap", out && "font-semibold text-bad")}>{a.rate ? `${vn(a.rate)} ${a.unit}/100 km` : "—"}{out ? " · SUSPECT" : ""}</td>
                  <td className="whitespace-nowrap text-muted">{a.band ? `${a.band[0]}–${a.band[1]}` : "—"}</td>
                </tr>
              );
            })}
          </Table>
        </Card>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="m-0 text-[18px] font-bold">{translate("quality.exception-queue")}</h2>
          <div data-index={filter === "open" ? 0 : 1} className="motion-segments inline-grid grid-cols-2 rounded-full border border-line bg-surface p-0.5 text-[13px] font-semibold">
            {(["open", "all"] as const).map((k) => (
              <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k} className="motion-segment min-h-11 rounded-full px-3 py-1.5">
                {k === "open" ? `${translate("quality.open")} (${q.exceptions.filter((e: any) => e.status === "OPEN").length})` : `${translate("quality.all")} (${q.exceptions.length})`}
              </button>
            ))}
          </div>
        </div>
        {list.length === 0 && <Notice tone="ok">{translate("quality.no-open-exceptions")}</Notice>}
        {list.map((e: any) => <ExceptionCard key={e.id} e={e} onDone={refresh} />)}
      </section>
    </>
  );
}

function ExceptionCard({ e, onDone }: { e: any; onDone: () => void }) {
  const { translate, tr, lang } = useI18n();
  const [action, setAction] = useState(e.actions[0] ?? "");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<LocalizedText | null>(null);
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
        <b>{lang === "en" ? RULE_EN[e.rule_code] ?? e.rule : e.rule}</b>
        <span className="text-[14px] text-muted">· {exceptionTarget(e.target, lang)}</span>
        <span className="ml-auto"><StateBadge s={e.status} /></span>
      </div>
      <p className="m-0 text-[14px] leading-relaxed">{exceptionDetail(e.rule_code, e.message, lang)}</p>
      {e.status === "RESOLVED" && <p className="m-0 text-[13px] text-muted">{translate("quality.resolved")}: {ACTION[e.resolution] ? tr(...ACTION[e.resolution]) : e.resolution}. {translate("quality.reason")}: {e.reason}</p>}
      {e.status === "OPEN" && e.actions.length > 0 && (
        <form onSubmit={resolve} className="flex flex-wrap items-center gap-2">
          <select value={action} onChange={(x) => setAction(x.target.value)} className={cx(inputCls, "!w-auto max-w-full")} aria-label={translate("quality.resolution")}>
            {e.actions.map((a: string) => <option key={a} value={a}>{ACTION[a] ? tr(...ACTION[a]) : a}</option>)}
          </select>
          <input value={reason} onChange={(x) => setReason(x.target.value)} className={cx(inputCls, "min-w-0 flex-[1_1_220px]")} placeholder={translate("import.reason-required-written-to-the")} aria-label={translate("quality.reason")} />
          <Button type="submit" busy={busy} disabled={reason.trim().length < 5}>{translate("quality.resolve")}</Button>
          {err && <span className="w-full text-[13px] font-semibold text-bad">{tr(...err)}</span>}
        </form>
      )}
      {e.status === "OPEN" && e.actions.length === 0 && e.severity === "HIGH" && <p className="m-0 text-[13px] text-muted">{translate("quality.fix-the-source-data-or")}</p>}
    </Card>
  );
}
