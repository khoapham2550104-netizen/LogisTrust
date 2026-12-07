"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { vn } from "@/lib/fmt";
import { useI18n, type Lang } from "@/lib/i18n";
import { Badge, cx, type Tone } from "./ui";

export function Bars({ rows, unit, digits = 1 }: { rows: { label: string; value: number; note?: string }[]; unit?: string; digits?: number }) {
  const max = Math.max(...rows.map((r) => r.value), 0) || 1;
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[minmax(0,150px)_minmax(0,1fr)_auto]">
          <span className="min-w-0 wrap-anywhere">{r.label}</span>
          <span className="col-span-2 row-start-2 h-2.5 rounded-full bg-brand-soft sm:col-span-1 sm:row-start-auto">
            <span className="chart-bar block h-full rounded-full bg-leaf" style={{ width: `${(100 * r.value) / max}%` }} />
          </span>
          <span className="col-start-2 row-start-1 text-right font-semibold tabular-nums sm:col-start-auto sm:row-start-auto">
            {vn(r.value, digits)}{unit ? ` ${unit}` : ""}{r.note ? <span className="ml-1 font-normal text-muted">{r.note}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Table({ head, children, className }: { head: React.ReactNode[]; children: React.ReactNode; className?: string }) {
  const { translate } = useI18n();
  return (
    <div role="region" aria-label={translate("bits.data-table")} tabIndex={0} className={cx("data-scroll min-w-0 max-w-full overflow-x-auto rounded-control border border-line bg-surface", className)}>
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-page text-xs text-muted">
          <tr>{head.map((h, i) => <th key={i} scope="col" className="px-3 py-3 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="[&_td]:border-t [&_td]:border-line [&_td]:px-3 [&_td]:py-3 [&_td]:align-top">{children}</tbody>
      </table>
    </div>
  );
}

const TIER: Record<string, [Tone, string, string]> = {
  A: ["ok", "Tier A · đo thực", "Tier A · measured"], B: ["info", "Tier B · suất tiêu hao", "Tier B · verified rate"], C: ["neutral", "Tier C", "Tier C"],
  EST: ["warn", "ESTIMATED", "ESTIMATED"],
};
export const TierBadge = ({ tier }: { tier?: string | null }) => {
  const { translate, tr } = useI18n();
  const t = tier ? TIER[tier] : null;
  return tier ? <Badge tone={t?.[0] ?? "neutral"}>{t ? tr(t[1], t[2]) : tier}</Badge> : <Badge tone="bad">{translate("bits.no-data")}</Badge>;
};

const SEV: Record<string, [Tone, string, string]> = {
  HIGH: ["bad", "Nghiêm trọng · chặn tính", "Critical · blocks calculation"], MEDIUM: ["warn", "Cần xem", "Review"], INFO: ["neutral", "Thông tin", "Info"],
};
export const SeverityBadge = ({ s }: { s: string }) => {
  const { tr } = useI18n();
  const x = SEV[s];
  return <Badge tone={x?.[0] ?? "neutral"}>{x ? tr(x[1], x[2]) : s}</Badge>;
};

const STATE: Record<string, [Tone, string, string]> = {
  DATA_READY: ["ok", "DATA_READY · sẵn sàng tính", "DATA_READY · ready to calculate"], NEEDS_DATA: ["warn", "NEEDS_DATA · còn ngoại lệ", "NEEDS_DATA · open exceptions"],
  COMPLETED: ["ok", "Hoàn tất", "Completed"], COMPLETED_WITH_WARNINGS: ["warn", "Hoàn tất, có dòng lỗi", "Completed with row errors"],
  FAILED: ["bad", "Thất bại", "Failed"], REVERTED: ["neutral", "Đã hoàn tác", "Reverted"],
  REVIEWED: ["ok", "Đã duyệt", "Reviewed"], DRAFT: ["neutral", "Nháp", "Draft"], REVIEW: ["info", "Chờ duyệt", "In review"], PUBLISHED: ["ok", "Đã phát hành", "Published"],
  SUPERSEDED: ["neutral", "Đã thay thế", "Superseded"], FROZEN: ["ok", "Đã chốt", "Frozen"], OPEN: ["warn", "Đang mở", "Open"], RESOLVED: ["ok", "Đã xử lý", "Resolved"], APPROVED: ["ok", "Đã duyệt", "Approved"],
  RETIRED: ["neutral", "Ngừng dùng", "Retired"],
};
export const StateBadge = ({ s }: { s: string }) => {
  const { lang } = useI18n();
  const x = STATE[s];
  return <Badge tone={x?.[0] ?? "neutral"}>{stateLabel(s, lang)}</Badge>;
};

export const stateLabel = (state: string, lang: Lang) => STATE[state]?.[lang === "vi" ? 1 : 2] ?? state;

export function DqiBadge({ dqi }: { dqi?: any }) {
  const { translate } = useI18n();
  if (!dqi?.dqi) return <Badge tone="neutral">DQI N/A</Badge>;
  const tone: Tone = dqi.band === "normal" ? "ok" : dqi.band === "warning" ? "warn" : "bad";
  return <Badge tone={tone}>DQI {vn(dqi.dqi)}{dqi.band === "low" ? translate("bits.low-dqi") : ""}</Badge>;
}

export function Kpi({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-panel border border-line bg-surface p-4">
      <span className="text-[13px] text-muted">{label}</span>
      <span className="text-2xl font-semibold leading-tight tabular-nums wrap-anywhere">{value}</span>
      {sub && <span className="text-[13px] text-muted">{sub}</span>}
    </div>
  );
}

export function TestNotice({ show }: { show?: boolean }) {
  const { translate } = useI18n();
  if (!show) return null;
  return (
    <div className="rounded-[12px] border border-warn-line bg-warn-soft px-4 py-3 text-[14px]">
      <b>{translate("bits.test-factors-illustrative-only")}</b>{" "}
      {translate("bits.the-demo-uses-the-specification")}
    </div>
  );
}
