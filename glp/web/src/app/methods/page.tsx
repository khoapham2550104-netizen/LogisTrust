"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { StateBadge, Table } from "@/components/bits";
import { Shell } from "@/components/Shell";
import { Badge, Card, Loading } from "@/components/ui";
import { dataLabel, sampleText } from "@/lib/display";
import { dayLabel, vn } from "@/lib/fmt";
import { useApi } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";

/** Tên 6 ví dụ chuẩn bằng tiếng Anh (máy chủ trả tiếng Việt). */
const CASE_EN: [string, string][] = [
  ["One diesel trip", "80 L; 20 t; 250 km"], ["Three shipments on one leg", "Leg 900 kgCO2e; 6000 / 5000 / 4000 tkm"],
  ["With an empty leg", "90 L; empty 80 km; loaded 10 t × 200 km"], ["Electric vehicle", "240 kWh; 6000 tkm"],
  ["Tank stock reconciliation", "Opening 80 L; purchased 500 L; closing 130 L; 20000 tkm"], ["tkm = 0", "Empty legs only (30 L, 100 km)"],
];

export default function MethodsPage() {
  const { translate } = useI18n();
  return (
    <Shell eyebrow={translate("assistant.reference")} title={translate("methods.methods-factors")}
      sub={translate("methods.formulas-golden-examples-run-live")}>
      <Inner />
    </Shell>
  );
}

function Inner() {
  const { translate, tr, lang } = useI18n();
  const { data: golden } = useApi<any[]>("/golden");
  const { data: factors } = useApi<any[]>("/factors");
  const { data: meta } = useApi<any>("/meta");
  if (!golden || !factors || !meta) return <Loading />;
  const allOk = golden.every((g) => g.ok);
  return (
    <>
      <Card className="flex flex-col gap-2 !p-5 text-[14.5px] leading-relaxed">
        <h2 className="m-0 text-[17px] font-bold">{translate("methods.formulas")} ({meta.method_version}, {translate("methods.boundary")} {meta.boundary})</h2>
        <p className="m-0 font-mono text-[14px]">E [kgCO2e] = ActivityData × EF &nbsp;·&nbsp; tkm = Σ<sub>leg</sub> m<sub>t</sub> × d<sub>km</sub> &nbsp;·&nbsp; I [gCO2e/tkm] = E × 1000 / tkm</p>
        <ul className="m-0 pl-5 text-[14px]">
          <li>{translate("methods.priority-tier-a-measured-fuel")}</li>
          <li>{translate("methods.if-tkm-0-intensity-is")}</li>
          <li>{translate("methods.evs-are-never-assumed-zero")}</li>
        </ul>
      </Card>
      <Card className="flex flex-col gap-3 !p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="m-0 text-[17px] font-bold">{translate("methods.golden-examples-spec-section-3")}</h2>
          <Badge tone={allOk ? "ok" : "bad"} icon={allOk ? "check" : "x"}>{allOk ? translate("methods.6-6-match-to-the") : translate("methods.some-examples-do-not-match")}</Badge>
        </div>
        <Table head={["#", translate("methods.case"), translate("methods.input"), translate("methods.expected"), translate("methods.engine-output"), ""]}>
          {golden.map((g) => <tr key={g.n}><td>{g.n}</td><td className="font-semibold">{lang === "en" ? CASE_EN[g.n - 1]?.[0] ?? g.case : g.case}</td><td>{lang === "en" ? CASE_EN[g.n - 1]?.[1] ?? g.input : g.input}</td><td>{g.expected}</td><td className="font-mono text-[13px]">{g.actual}</td><td>{g.ok ? "✓" : "✗"}</td></tr>)}
        </Table>
        <p className="m-0 text-[12.5px] text-muted">{translate("methods.illustrative-factors-diesel-3-00")}</p>
      </Card>
      <Card className="flex flex-col gap-3 !p-5">
        <h2 className="m-0 text-[17px] font-bold">{translate("methods.factor-registry")}</h2>
        <Table head={[translate("admin.code"), translate("admin.energy"), translate("admin.value"), translate("admin.boundary"), translate("admin.validity"), translate("admin.status"), translate("admin.created-approved-by"), translate("methods.source")]}>
          {factors.map((f) => (
            <tr key={f.code + f.version}>
              <td className="font-semibold">{f.code} v{f.version}{f.is_test && <span className="block text-[12px] font-bold text-bad">{translate("methods.illustrative-only")}</span>}</td>
              <td>{dataLabel(f.energy, lang)}</td><td className="whitespace-nowrap">{vn(f.value, 6)} {f.unit}</td><td>{dataLabel(f.boundary, lang)}</td><td className="whitespace-nowrap">{dayLabel(f.valid_from)} → {f.valid_to ? dayLabel(f.valid_to) : translate("admin.now")}</td>
              <td><StateBadge s={f.status} /></td><td className="text-[13px]">{f.created_by} / {f.approved_by || translate("admin.not-approved")}</td><td className="text-[13px] text-muted">{sampleText(f.source, lang)}</td>
            </tr>
          ))}
        </Table>
        <p className="m-0 text-[12.5px] text-muted">{translate("methods.test-factors-calculate-but-block")}</p>
      </Card>
      <Card className="flex flex-col gap-2 !p-5 text-[14px]">
        <h2 className="m-0 text-[17px] font-bold">Data Quality Index ({meta.dqi.version})</h2>
        <p className="m-0">{lang === "en"
          ? `Weights: Completeness 25 · Plausibility 20 · Traceability 20 · Timeliness 10 · Reconciliation 25. Reconciliation score by tier: Tier A 100, Tier B 60, Tier C 30, estimate 0. Timeliness: loaded within ${meta.dqi.timeliness_days} days after the period.`
          : `Trọng số: ${Object.entries(meta.dqi.weights).map(([k, w]) => `${meta.dqi.labels[k]} ${w}`).join(" · ")}. Điểm đối soát theo cấp: Tier A 100, Tier B 60, Tier C 30, ước tính 0. Kịp thời: nạp trong ${meta.dqi.timeliness_days} ngày sau kỳ.`}</p>
        <p className="m-0 text-muted">{tr(meta.dqi.status, "Proposal, pending Product Owner approval")}.</p>
      </Card>
    </>
  );
}
