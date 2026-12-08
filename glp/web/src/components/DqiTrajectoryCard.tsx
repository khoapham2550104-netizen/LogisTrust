"use client";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Ico } from "@/components/icons";
import { cx, Icon } from "@/components/ui";
import {
  type ApiCalculationRun,
  buildDqiTrajectory,
  DQI_DIMENSION_LABEL_KEYS,
  DQI_DIMENSION_ORDER,
  DQI_THRESHOLDS,
  DQI_WEIGHTS,
  type DqiBand,
  type DqiRunPoint,
  type DqiSourceTag,
  findLowestDimension,
  formatDeltaVisual,
  formatDqiScore,
  getDqiBand,
  runShortLabel,
} from "@/lib/dqi";
import { monthLabel } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/locales/vi";

type Props = {
  runs: readonly ApiCalculationRun[] | null;
  runsError?: unknown;
  org?: { legal_name?: string | null; tax_id?: string | null } | null;
  activeRunId?: number | null;
};

const BAND_META: Readonly<
  Record<
    DqiBand,
    {
      labelKey: MessageKey;
      icon: "check" | "alert" | "x";
      pillCls: string;
      colorVar: string;
      textCls: string;
    }
  >
> = {
  ready: {
    labelKey: "dqi.band-ready",
    icon: "check",
    pillCls:
      "border-[var(--color-dqi-ready-line)] bg-[var(--color-dqi-ready-soft)] text-[var(--color-dqi-ready)]",
    colorVar: "var(--color-dqi-ready)",
    textCls: "text-[var(--color-dqi-ready)]",
  },
  review: {
    labelKey: "dqi.band-review",
    icon: "alert",
    pillCls:
      "border-[var(--color-dqi-review-line)] bg-[var(--color-dqi-review-soft)] text-[var(--color-dqi-review)]",
    colorVar: "var(--color-dqi-review)",
    textCls: "text-[var(--color-dqi-review)]",
  },
  low: {
    labelKey: "dqi.band-low",
    icon: "x",
    pillCls:
      "border-[var(--color-dqi-low-line)] bg-[var(--color-dqi-low-soft)] text-[var(--color-dqi-low)]",
    colorVar: "var(--color-dqi-low)",
    textCls: "text-[var(--color-dqi-low)]",
  },
};

const SOURCE_META: Readonly<Record<DqiSourceTag, { key: MessageKey; cls: string }>> = {
  "sample-fallback": {
    key: "dqi.source-sample-fallback",
    cls: "border-line bg-page text-muted",
  },
  "sample-scored": {
    key: "dqi.source-sample-scored",
    cls: "border-[var(--color-dqi-review-line)] bg-[var(--color-dqi-review-soft)] text-[var(--color-dqi-review)]",
  },
  "live-test": {
    key: "dqi.source-live-test",
    cls: "border-[var(--color-dqi-review-line)] bg-[var(--color-dqi-review-soft)] text-[var(--color-dqi-review)]",
  },
  live: {
    key: "dqi.source-live",
    cls: "border-[var(--color-dqi-ready-line)] bg-[var(--color-dqi-ready-soft)] text-[var(--color-dqi-ready)]",
  },
};

export function DqiTrajectoryCard({ runs, runsError, org, activeRunId }: Props) {
  const { translate } = useI18n();
  const gradientId = useId();
  const nodeRefs = useRef<(SVGGElement | null)[]>([]);
  const pillRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const trajectory = useMemo(() => buildDqiTrajectory(runs, org), [runs, org]);
  const points = trajectory.points;

  const preferredIndex = useMemo(() => {
    if (trajectory.mode === "live" && activeRunId != null) {
      const idx = points.findIndex((p) => p.runId === activeRunId);
      if (idx >= 0) return idx;
    }
    return Math.max(0, points.length - 1);
  }, [trajectory.mode, activeRunId, points]);

  const preferredKey = points[preferredIndex]?.key ?? null;
  const pointsSig = points.map((p) => p.key).join("|");

  const [selectedKey, setSelectedKey] = useState<string | null>(preferredKey);

  // Keep selection synced when trajectory dataset or active period run changes.
  useEffect(() => {
    setSelectedKey(preferredKey);
  }, [preferredKey, pointsSig]);

  const selectedIndex = useMemo(() => {
    const idx = points.findIndex((p) => p.key === selectedKey);
    return idx >= 0 ? idx : preferredIndex;
  }, [points, selectedKey, preferredIndex]);

  const selected = points[selectedIndex] ?? points[points.length - 1];
  const previous = selectedIndex > 0 ? points[selectedIndex - 1] : null;
  const bandMeta = BAND_META[selected.band];
  const sourceMeta = SOURCE_META[trajectory.sourceTag];

  function selectByIndex(idx: number, focusTarget?: "node" | "pill") {
    const clamped = Math.max(0, Math.min(points.length - 1, idx));
    const nextPoint = points[clamped];
    if (!nextPoint) return;
    setSelectedKey(nextPoint.key);
    if (focusTarget === "node") {
      nodeRefs.current[clamped]?.focus();
    } else if (focusTarget === "pill") {
      pillRefs.current[clamped]?.focus();
    }
  }

  function handleNavKey(
    e: React.KeyboardEvent,
    idx: number,
    target: "node" | "pill",
  ) {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      selectByIndex((idx + 1) % points.length, target);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      selectByIndex((idx - 1 + points.length) % points.length, target);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectByIndex(0, target);
    } else if (e.key === "End") {
      e.preventDefault();
      selectByIndex(points.length - 1, target);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      selectByIndex(idx);
    }
  }

  function deltaDescription(point: DqiRunPoint, prev: DqiRunPoint | null): string | null {
    if (point.delta === null) return null;
    const prevLabel = prev
      ? runShortLabel(prev, translate)
      : translate("dqi.batch-label", Math.max(1, point.batchNumber - 1));
    const absText = formatDqiScore(Math.abs(point.delta));
    const prevScoreText = prev ? formatDqiScore(prev.score) : formatDqiScore(point.score - point.delta);
    const currScoreText = formatDqiScore(point.score);
    if (point.delta > 0) {
      return translate("dqi.delta-aria-up", absText, prevLabel, prevScoreText, currScoreText);
    }
    if (point.delta < 0) {
      return translate("dqi.delta-aria-down", absText, prevLabel, prevScoreText, currScoreText);
    }
    return translate("dqi.delta-aria-flat", prevLabel, currScoreText);
  }

  function diagnosticNote(point: DqiRunPoint): string {
    if (point.isSynthetic && point.sampleNoteKey) {
      return translate(point.sampleNoteKey);
    }
    const periodText = point.period ? monthLabel(point.period) : "—";
    const runNum = point.runId ?? point.batchNumber;
    const lowest = findLowestDimension(point.components);
    if (!lowest) {
      return translate("dqi.live-note-basic", periodText, runNum, formatDqiScore(point.score));
    }
    if (lowest.value >= 100) {
      return translate("dqi.live-note-full", periodText, runNum);
    }
    return translate(
      "dqi.live-note-lowest",
      periodText,
      runNum,
      translate(DQI_DIMENSION_LABEL_KEYS[lowest.key]),
      formatDqiScore(lowest.value),
    );
  }

  // Responsive inline SVG coordinate math (0..460 x 0..172)
  const W = 460;
  const H = 172;
  const padLeft = 34;
  const padRight = 92;
  const padTop = 30;
  const padBottom = 30;
  const plotW = W - padLeft - padRight;
  const plotH = H - padTop - padBottom;
  const minScore = Math.min(...points.map((p) => p.score));
  const yMin = minScore < 48 ? 0 : 40;
  const yMax = 100;
  const yFor = (val: number) =>
    padTop + ((yMax - Math.max(yMin, Math.min(yMax, val))) / (yMax - yMin)) * plotH;
  const xInset = points.length <= 3 ? 28 : 18;
  const xFor = (idx: number) => {
    if (points.length <= 1) return padLeft + plotW / 2;
    const span = plotW - xInset * 2;
    return padLeft + xInset + (idx / (points.length - 1)) * span;
  };

  const coords = points.map((p, idx) => ({
    point: p,
    x: xFor(idx),
    y: yFor(p.score),
  }));
  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");
  const baselineY = padTop + plotH;
  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
      : "";
  const y80 = yFor(DQI_THRESHOLDS.ready);
  const y60 = yFor(DQI_THRESHOLDS.review);
  const yTicks = yMin === 0 ? [100, 80, 60, 0] : [100, 80, 60, 40];

  const selectedLabel = runShortLabel(selected, translate);
  const selectedScoreText = formatDqiScore(selected.score);
  const selectedDeltaAria = deltaDescription(selected, previous);

  return (
    <section className="dqi-card motion-sheen flex h-full min-w-0 flex-1 flex-col gap-4 rounded-panel border border-line p-4 sm:p-6">
      {/* Header: dot-prefixed eyebrow + source tag + two-tone ExtraBold h1 */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="kicker">{translate("dqi.eyebrow")}</span>
          <span
            className={cx(
              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide",
              sourceMeta.cls,
            )}
          >
            {translate(sourceMeta.key)}
          </span>
        </div>
        <h1 className="display-heading m-0 py-[0.04em] text-[1.45rem] uppercase leading-[1.22] tracking-[-0.02em] wrap-anywhere sm:text-[1.7rem] xl:text-[1.8rem]">
          <span>{translate("dqi.title-lead")}</span>{" "}
          <span className="text-[var(--color-display-accent)]">
            {translate("dqi.title-accent")}
          </span>
        </h1>
      </div>

      {/* Distinct single-real-run callout (never mixed into the sample fallback trajectory) */}
      {trajectory.singleRealRun && (() => {
        const single = trajectory.singleRealRun;
        const singleBand = BAND_META[single.band];
        return (
          <div className="flex flex-col gap-1.5 rounded-control border border-[var(--color-dqi-ready-line)] bg-[var(--color-dqi-subpanel)] px-3 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-ink">
                {translate(
                  "dqi.single-real-heading",
                  single.period ? monthLabel(single.period) : "—",
                  single.runId ?? 1,
                )}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <b className="mono-metric text-sm font-bold text-[var(--color-display-ink)]">
                  {formatDqiScore(single.score)}%
                </b>
                <span
                  className={cx(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold",
                    singleBand.pillCls,
                  )}
                >
                  <Icon name={singleBand.icon} size={12} />
                  {translate(singleBand.labelKey)}
                </span>
              </div>
            </div>
            <p className="m-0 text-xs font-medium leading-relaxed text-muted">
              {translate("dqi.single-real-note")}
            </p>
          </div>
        );
      })()}

      {Boolean(runsError) && trajectory.mode === "fallback" && (
        <p role="status" className="m-0 text-xs font-medium text-muted">
          {translate("dqi.chart-error")}
        </p>
      )}

      {/* Prominent KPI Status Strip */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-baseline gap-1.5">
          <span className="display-kpi text-4xl text-[var(--color-display-ink)] sm:text-[2.65rem]">
            {selectedScoreText}%
          </span>
        </div>

        {selected.delta !== null ? (
          <span
            title={selectedDeltaAria ?? undefined}
            aria-label={selectedDeltaAria ?? undefined}
            className={cx(
              "mono-metric inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold",
              selected.delta > 0
                ? "border-[var(--color-dqi-ready-line)] bg-[var(--color-dqi-ready-soft)] text-[var(--color-dqi-ready)]"
                : selected.delta < 0
                  ? "border-[var(--color-dqi-review-line)] bg-[var(--color-dqi-review-soft)] text-[var(--color-dqi-review)]"
                  : "border-line bg-page text-muted",
            )}
          >
            {formatDeltaVisual(selected.delta)}
          </span>
        ) : (
          <span className="mono-metric inline-flex items-center rounded-full border border-line bg-page px-2.5 py-1 text-xs font-bold text-muted">
            {translate("dqi.baseline-pill")}
          </span>
        )}

        <span
          className={cx(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold",
            bandMeta.pillCls,
          )}
        >
          <Icon name={bandMeta.icon} size={13} />
          <span>{translate(bandMeta.labelKey)}</span>
        </span>
      </div>

      {/* Interactive Responsive Inline SVG Trajectory Chart */}
      <div className="flex flex-col gap-2.5 rounded-control border border-line bg-[var(--color-dqi-subpanel)] p-3">
        <span className="sr-only" aria-live="polite">
          {translate(
            "dqi.score-announcement",
            selectedLabel,
            selectedScoreText,
            translate(bandMeta.labelKey),
          )}
        </span>
        <ul className="sr-only" aria-label={translate("dqi.chart-aria")}>
          {points.map((p, idx) => {
            const lbl = runShortLabel(p, translate);
            const prevPt = idx > 0 ? points[idx - 1] : null;
            const dText = deltaDescription(p, prevPt);
            return (
              <li key={p.key}>
                {dText
                  ? translate("dqi.node-aria", lbl, formatDqiScore(p.score), translate(BAND_META[p.band].labelKey), dText)
                  : translate("dqi.node-aria-baseline", lbl, formatDqiScore(p.score), translate(BAND_META[p.band].labelKey))}
              </li>
            );
          })}
        </ul>

        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="group"
          aria-label={translate("dqi.chart-aria")}
          className="block h-auto w-full overflow-visible select-none"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-dqi-line)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--color-dqi-line)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Y-axis ticks & subtle horizontal base/top lines */}
          {yTicks.map((tickVal) => {
            const y = yFor(tickVal);
            return (
              <g key={tickVal}>
                <text
                  x={padLeft - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="var(--color-muted)"
                  fontSize="10"
                  fontWeight="600"
                  className="mono-metric"
                >
                  {tickVal}
                </text>
                {tickVal !== DQI_THRESHOLDS.ready && tickVal !== DQI_THRESHOLDS.review && (
                  <line
                    x1={padLeft}
                    x2={W - padRight}
                    y1={y}
                    y2={y}
                    stroke="var(--color-dqi-grid)"
                    strokeWidth="1"
                    strokeOpacity="0.55"
                  />
                )}
              </g>
            );
          })}

          {/* Horizontal dashed reference line: Target >= 80% */}
          <line
            x1={padLeft}
            x2={W - padRight}
            y1={y80}
            y2={y80}
            stroke="var(--color-dqi-ready)"
            strokeWidth="1.25"
            strokeDasharray="5 4"
            strokeOpacity="0.85"
          />
          <text
            x={W - padRight + 6}
            y={y80 + 3.5}
            textAnchor="start"
            fill="var(--color-dqi-ready)"
            fontSize="10.5"
            fontWeight="700"
            className="mono-metric"
          >
            {translate("dqi.threshold-target-80")}
          </text>

          {/* Horizontal dashed reference line: Band 60% */}
          <line
            x1={padLeft}
            x2={W - padRight}
            y1={y60}
            y2={y60}
            stroke="var(--color-dqi-review)"
            strokeWidth="1.25"
            strokeDasharray="5 4"
            strokeOpacity="0.85"
          />
          <text
            x={W - padRight + 6}
            y={y60 + 3.5}
            textAnchor="start"
            fill="var(--color-dqi-review)"
            fontSize="10.5"
            fontWeight="700"
            className="mono-metric"
          >
            {translate("dqi.threshold-band-60")}
          </text>

          {/* Area fill & trajectory polyline */}
          {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="var(--color-dqi-line)"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Interactive nodes */}
          {coords.map(({ point, x, y }, idx) => {
            const isSelected = idx === selectedIndex;
            const pBand = BAND_META[point.band];
            const lbl = runShortLabel(point, translate);
            const prevPt = idx > 0 ? points[idx - 1] : null;
            const dText = deltaDescription(point, prevPt);
            const aria = dText
              ? translate("dqi.node-aria", lbl, formatDqiScore(point.score), translate(pBand.labelKey), dText)
              : translate("dqi.node-aria-baseline", lbl, formatDqiScore(point.score), translate(pBand.labelKey));
            return (
              <g
                key={point.key}
                ref={(el) => {
                  nodeRefs.current[idx] = el;
                }}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={aria}
                onClick={() => selectByIndex(idx)}
                onKeyDown={(e) => handleNavKey(e, idx, "node")}
                className="dqi-node-group"
              >
                {/* Generous hit target */}
                <circle cx={x} cy={y} r={18} fill="transparent" />
                {/* Keyboard focus ring */}
                <circle
                  cx={x}
                  cy={y}
                  r={12.5}
                  fill="none"
                  stroke="var(--color-focus)"
                  strokeWidth="2.2"
                  opacity={0}
                  className="dqi-node-focus"
                />
                {/* Selected node halo */}
                {isSelected && (
                  <circle
                    cx={x}
                    cy={y}
                    r={10}
                    fill={pBand.colorVar}
                    fillOpacity="0.22"
                  />
                )}
                {/* Node dot */}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 6.2 : 4.8}
                  fill={pBand.colorVar}
                  stroke="var(--color-surface)"
                  strokeWidth="2"
                />
                {/* Score readout above node */}
                <text
                  x={x}
                  y={y - 13}
                  textAnchor="middle"
                  fill={isSelected ? "var(--color-display-ink)" : "var(--color-ink)"}
                  fontSize={isSelected ? "12.5" : "11"}
                  fontWeight={isSelected ? "800" : "700"}
                  className="mono-metric"
                >
                  {formatDqiScore(point.score)}%
                </text>
                {/* X-axis run label */}
                <text
                  x={x}
                  y={H - 8}
                  textAnchor="middle"
                  fill={isSelected ? "var(--color-display-ink)" : "var(--color-muted)"}
                  fontSize="11"
                  fontWeight={isSelected ? "700" : "600"}
                >
                  {lbl}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Compact run selector pills */}
        <div
          role="group"
          aria-label={translate("dqi.run-selector-aria")}
          className="flex flex-wrap gap-1.5"
        >
          {points.map((point, idx) => {
            const isSelected = idx === selectedIndex;
            const lbl = runShortLabel(point, translate);
            return (
              <button
                key={point.key}
                ref={(el) => {
                  pillRefs.current[idx] = el;
                }}
                type="button"
                aria-pressed={isSelected}
                onClick={() => selectByIndex(idx)}
                onKeyDown={(e) => handleNavKey(e, idx, "pill")}
                className={cx(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors",
                  isSelected
                    ? "border-brand bg-brand text-white"
                    : "border-line bg-surface text-ink hover:bg-page",
                )}
              >
                <span>{lbl}</span>
                <span className={cx("mono-metric text-[11.5px]", isSelected ? "text-white/95" : "text-muted")}>
                  {formatDqiScore(point.score)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5-Dimension DQI v1 Breakdown */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-muted">
            {translate("dqi.breakdown-heading")}
          </h2>
          <span className="mono-metric text-[11.5px] font-semibold text-muted">
            {selectedLabel}
          </span>
        </div>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {DQI_DIMENSION_ORDER.map((dim) => {
            const val = selected.components[dim];
            const weight = DQI_WEIGHTS[dim];
            const label = translate(DQI_DIMENSION_LABEL_KEYS[dim]);
            const dimBand = val === null ? null : getDqiBand(val);
            const dimMeta = dimBand ? BAND_META[dimBand] : null;
            const isLow = dimBand === "low";
            return (
              <li
                key={dim}
                className={cx(
                  "flex flex-col gap-1 rounded-control px-2 py-1",
                  isLow && "bg-[var(--color-dqi-low-soft)]/70",
                )}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex min-w-0 items-center gap-1.5 font-semibold text-ink">
                    <span className="truncate">{label}</span>
                    <span
                      title={translate("dqi.weight-label", weight)}
                      className="mono-metric shrink-0 rounded bg-page px-1.5 py-0.5 text-[10.5px] font-semibold text-muted"
                    >
                      {weight}%
                    </span>
                  </span>
                  <span
                    className={cx(
                      "mono-metric shrink-0 font-bold",
                      dimMeta ? dimMeta.textCls : "text-muted",
                    )}
                  >
                    {val === null ? translate("dqi.dim-unavailable") : `${formatDqiScore(val)}%`}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={val === null ? 0 : Math.round(val)}
                  aria-label={`${label} (${weight}%): ${val === null ? translate("dqi.dim-unavailable") : `${formatDqiScore(val)}%`}`}
                  className="h-2 overflow-hidden rounded-full bg-page"
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-200 ease-out"
                    style={{
                      width: `${val === null ? 0 : Math.max(0, Math.min(100, val))}%`,
                      backgroundColor: dimMeta ? dimMeta.colorVar : "var(--color-line)",
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Diagnostic Note + Direct Check Data Action + Disclaimer */}
      <div className="mt-auto flex flex-col gap-2.5 pt-1">
        <div className="flex flex-col items-start gap-2.5 rounded-control border border-line bg-[var(--color-dqi-subpanel)] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="m-0 min-w-0 flex-1 text-xs font-medium leading-relaxed text-ink sm:text-[13px]">
            {diagnosticNote(selected)}
          </p>
          {selected.band !== "ready" && (
            <Link
              href="/quality"
              className="motion-action inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-control bg-brand px-3 py-1.5 text-xs font-bold text-white no-underline hover:bg-brand-dark"
            >
              <span>{translate("dqi.action-check-data")}</span>
              <Ico name="arrow" size={14} />
            </Link>
          )}
        </div>
        <p className="m-0 text-[11.5px] font-medium leading-relaxed text-muted">
          {translate("dqi.disclaimer")}
        </p>
      </div>
    </section>
  );
}
