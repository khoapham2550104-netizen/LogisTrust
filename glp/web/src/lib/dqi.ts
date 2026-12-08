import type { MessageKey } from "./locales/vi";
import { monthShort, vn } from "./fmt";

export type DqiDimensionKey =
  | "completeness"
  | "reconciliation"
  | "plausibility"
  | "traceability"
  | "timeliness";

export type DqiBand = "ready" | "review" | "low";

export const DQI_DIMENSION_ORDER: readonly DqiDimensionKey[] = [
  "completeness",
  "reconciliation",
  "plausibility",
  "traceability",
  "timeliness",
] as const;

export const DQI_WEIGHTS: Readonly<Record<DqiDimensionKey, number>> = {
  completeness: 25,
  reconciliation: 25,
  plausibility: 20,
  traceability: 20,
  timeliness: 10,
};

export const DQI_THRESHOLDS = {
  ready: 80,
  review: 60,
} as const;

export const DQI_DIMENSION_LABEL_KEYS: Readonly<Record<DqiDimensionKey, MessageKey>> = {
  completeness: "dqi.dim-completeness",
  reconciliation: "dqi.dim-reconciliation",
  plausibility: "dqi.dim-plausibility",
  traceability: "dqi.dim-traceability",
  timeliness: "dqi.dim-timeliness",
};

export type ApiCalculationRun = {
  id: number;
  period: string;
  status: string;
  uses_test_factors?: boolean;
  created_at?: string;
  dqi?: {
    version?: string;
    dqi?: string | number | null;
    band?: string | null;
    components?: Partial<Record<DqiDimensionKey, string | number | null>> | null;
  } | null;
};

export type DqiComponents = Readonly<Record<DqiDimensionKey, number | null>>;

export type DqiRunPoint = {
  key: string;
  runId: number | null;
  period: string | null;
  batchNumber: number;
  score: number;
  delta: number | null;
  band: DqiBand;
  components: DqiComponents;
  usesTestFactors: boolean;
  isSynthetic: boolean;
  sampleNoteKey?: MessageKey;
  duplicatePeriod?: boolean;
};

export type DqiSourceTag =
  | "sample-fallback"
  | "sample-scored"
  | "live-test"
  | "live";

export type DqiTrajectoryData = {
  mode: "live" | "fallback";
  sourceTag: DqiSourceTag;
  points: readonly DqiRunPoint[];
  singleRealRun: DqiRunPoint | null;
  totalRealRuns: number;
};

/** Exact weighted DQI v1 calculation using integer tenths to avoid float drift. */
export function computeWeightedDqi(
  components: Readonly<Record<DqiDimensionKey, number>>,
): number {
  let weightedTenths = 0;
  for (const key of DQI_DIMENSION_ORDER) {
    weightedTenths += Math.round(components[key] * 10) * DQI_WEIGHTS[key];
  }
  return Math.round(weightedTenths / 100) / 10;
}

/** Exact DQI v1 band classification: >=80 ready, >=60 & <80 review, <60 low. */
export function getDqiBand(score: number): DqiBand {
  if (score >= DQI_THRESHOLDS.ready) return "ready";
  if (score >= DQI_THRESHOLDS.review) return "review";
  return "low";
}

const API_BAND_MAP: Readonly<Record<string, DqiBand>> = {
  normal: "ready",
  warning: "review",
  low: "low",
};

/** Maps backend dqi.band (computed from unrounded Decimal) to UI band; falls back to score classification only when missing/unknown. */
export function resolveApiDqiBand(
  apiBand: string | null | undefined,
  score: number,
): DqiBand {
  if (apiBand && Object.hasOwn(API_BAND_MAP, apiBand)) {
    return API_BAND_MAP[apiBand];
  }
  return getDqiBand(score);
}

function parseScore(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : null;
}

function subtractPoints(current: number, previous: number): number {
  return Math.round((current - previous) * 10) / 10;
}

const SAMPLE_DEFS: readonly {
  key: string;
  batchNumber: number;
  components: Readonly<Record<DqiDimensionKey, number>>;
  noteKey: MessageKey;
}[] = [
  {
    key: "sample-1",
    batchNumber: 1,
    components: {
      completeness: 70,
      reconciliation: 64,
      plausibility: 75,
      traceability: 70,
      timeliness: 75,
    },
    noteKey: "dqi.sample-note-1",
  },
  {
    key: "sample-2",
    batchNumber: 2,
    components: {
      completeness: 80,
      reconciliation: 88,
      plausibility: 75,
      traceability: 75,
      timeliness: 80,
    },
    noteKey: "dqi.sample-note-2",
  },
  {
    key: "sample-3",
    batchNumber: 3,
    components: {
      completeness: 70,
      reconciliation: 52,
      plausibility: 65,
      traceability: 70,
      timeliness: 75,
    },
    noteKey: "dqi.sample-note-3",
  },
];

export const SAMPLE_DQI_POINTS: readonly DqiRunPoint[] = SAMPLE_DEFS.map(
  (item, idx, arr) => {
    const score = computeWeightedDqi(item.components);
    const prevScore = idx > 0 ? computeWeightedDqi(arr[idx - 1].components) : null;
    return {
      key: item.key,
      runId: null,
      period: null,
      batchNumber: item.batchNumber,
      score,
      delta: prevScore === null ? null : subtractPoints(score, prevScore),
      band: getDqiBand(score),
      components: item.components,
      usesTestFactors: false,
      isSynthetic: true,
      sampleNoteKey: item.noteKey,
    };
  },
);

export function isSampleWorkspaceOrg(
  org: { legal_name?: string | null; tax_id?: string | null } | null | undefined,
): boolean {
  if (!org) return false;
  return (
    org.tax_id === "0319999999" ||
    (org.legal_name ?? "").includes("(dữ liệu mẫu)")
  );
}

function toRealPoint(
  run: ApiCalculationRun,
  batchNumber: number,
  previousScore: number | null,
  duplicatePeriod: boolean,
): DqiRunPoint {
  const score = parseScore(run.dqi?.dqi) ?? 0;
  const rawComp = run.dqi?.components ?? {};
  const components: DqiComponents = {
    completeness: parseScore(rawComp.completeness),
    reconciliation: parseScore(rawComp.reconciliation),
    plausibility: parseScore(rawComp.plausibility),
    traceability: parseScore(rawComp.traceability),
    timeliness: parseScore(rawComp.timeliness),
  };
  return {
    key: `run-${run.id}`,
    runId: run.id,
    period: run.period,
    batchNumber,
    score,
    delta: previousScore === null ? null : subtractPoints(score, previousScore),
    band: resolveApiDqiBand(run.dqi?.band, score),
    components,
    usesTestFactors: Boolean(run.uses_test_factors),
    isSynthetic: false,
    duplicatePeriod,
  };
}

/**
 * Builds the Overview DQI trajectory from same-tenant GET /calculation-runs.
 * - >= 2 scored runs: plots real chronological runs (up to latest 6), never mixing synthetic data.
 * - 1 scored run: preserves the single real run separately while showing the labelled sample fallback.
 * - 0 scored runs: shows the labelled 3-run illustrative sample trajectory (70 -> 80 -> 65).
 */
export function buildDqiTrajectory(
  runs: readonly ApiCalculationRun[] | null | undefined,
  org?: { legal_name?: string | null; tax_id?: string | null } | null,
  maxPoints = 6,
): DqiTrajectoryData {
  const scored = (runs ?? [])
    .filter(
      (r) =>
        (r.status === "COMPLETED" || r.status === "REVIEWED") &&
        parseScore(r.dqi?.dqi) !== null,
    )
    .slice()
    .sort((a, b) => {
      if (a.id !== b.id) return a.id - b.id;
      return (a.created_at ?? "").localeCompare(b.created_at ?? "");
    });

  if (scored.length >= 2) {
    const startOffset = Math.max(0, scored.length - maxPoints);
    const windowed = scored.slice(startOffset);
    const periodCounts = new Map<string, number>();
    for (const r of windowed) {
      periodCounts.set(r.period, (periodCounts.get(r.period) ?? 0) + 1);
    }
    const points = windowed.map((r, idx) => {
      const prevRun = idx > 0 ? windowed[idx - 1] : startOffset > 0 ? scored[startOffset - 1] : null;
      const prevScore = prevRun ? parseScore(prevRun.dqi?.dqi) : null;
      return toRealPoint(
        r,
        startOffset + idx + 1,
        prevScore,
        (periodCounts.get(r.period) ?? 0) > 1,
      );
    });
    const sampleOrg = isSampleWorkspaceOrg(org);
    const anyTest = points.some((p) => p.usesTestFactors);
    const sourceTag: DqiSourceTag = sampleOrg
      ? "sample-scored"
      : anyTest
        ? "live-test"
        : "live";
    return {
      mode: "live",
      sourceTag,
      points,
      singleRealRun: null,
      totalRealRuns: scored.length,
    };
  }

  const singleRealRun =
    scored.length === 1 ? toRealPoint(scored[0], 1, null, false) : null;

  return {
    mode: "fallback",
    sourceTag: "sample-fallback",
    points: SAMPLE_DQI_POINTS,
    singleRealRun,
    totalRealRuns: scored.length,
  };
}

export function formatDqiScore(score: number): string {
  const isWhole = Math.abs(score - Math.round(score)) < 0.001;
  return vn(score, isWhole ? 0 : 1);
}

export function formatDeltaVisual(delta: number): string {
  const abs = Math.abs(delta);
  const isWhole = Math.abs(abs - Math.round(abs)) < 0.001;
  const formatted = vn(abs, isWhole ? 0 : 1);
  if (delta > 0) return `+${formatted}%`;
  if (delta < 0) return `−${formatted}%`;
  return `0%`;
}

export function findLowestDimension(
  components: DqiComponents,
): { key: DqiDimensionKey; value: number } | null {
  let lowest: { key: DqiDimensionKey; value: number } | null = null;
  for (const key of DQI_DIMENSION_ORDER) {
    const val = components[key];
    if (val === null) continue;
    if (!lowest || val < lowest.value) {
      lowest = { key, value: val };
    }
  }
  return lowest;
}

export function runShortLabel(
  point: DqiRunPoint,
  translate: (key: MessageKey, ...args: (string | number | null | undefined)[]) => string,
): string {
  if (point.isSynthetic || !point.period) {
    return translate("dqi.batch-label", point.batchNumber);
  }
  const shortMonth = monthShort(point.period);
  if (point.duplicatePeriod && point.runId !== null) {
    return `${shortMonth} #${point.runId}`;
  }
  return shortMonth;
}
