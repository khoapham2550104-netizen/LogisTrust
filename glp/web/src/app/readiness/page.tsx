"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Kpi, StateBadge } from "@/components/bits";
import { Shell } from "@/components/Shell";
import { PackHandoff } from "@/components/PackHandoff";
import { Button, Card, Field, inputCls, Loading, Notice } from "@/components/ui";
import { api, download, errorMessage } from "@/lib/api";
import { useApp } from "@/lib/app";
import { monthLabel, vn } from "@/lib/fmt";
import { useApi } from "@/lib/hooks";
import { useI18n, type LocalizedText } from "@/lib/i18n";
import { improvementText, scenarioAssumption } from "@/lib/display";

const FIELDS: [string, string, string, string, string][] = [
  ["vehicles", "Số xe diesel thay bằng xe điện", "Diesel vehicles replaced by EVs", "xe", "vehicles"],
  ["km_per_year", "Km mỗi xe mỗi năm", "Km per vehicle per year", "km", "km"],
  ["diesel_l_per_100km", "Diesel hiện tại", "Current diesel", "L/100 km", "L/100 km"],
  ["ev_kwh_per_100km", "Xe điện thay thế", "Replacement EV", "kWh/100 km", "kWh/100 km"],
  ["diesel_ef", "Hệ số diesel", "Diesel factor", "kgCO2e/L", "kgCO2e/L"],
  ["grid_ef", "Hệ số lưới điện", "Grid factor", "kgCO2e/kWh", "kgCO2e/kWh"],
  ["capex_per_vehicle_vnd", "CAPEX mỗi xe (xe + sạc)", "CAPEX per vehicle (vehicle + charger)", "đồng", "VND"],
  ["uncertainty_pct", "Độ bất định suất tiêu hao", "Consumption uncertainty", "±%", "±%"],
];

/* FR6 (tuỳ chọn): đơn giá do người dùng nhập, máy chủ không tự điền giá */
const ECON: [string, string, string, string, string][] = [
  ["diesel_price_vnd_per_l", "Giá diesel", "Diesel price", "đồng/L", "VND/L"],
  ["electricity_price_vnd_per_kwh", "Giá điện", "Electricity price", "đồng/kWh", "VND/kWh"],
  ["electricity_price_high_vnd_per_kwh", "Giá điện nếu tăng (độ nhạy)", "Higher electricity price (sensitivity)", "đồng/kWh", "VND/kWh"],
  ["incremental_capex_per_vehicle_vnd", "CAPEX tăng thêm mỗi xe so với xe diesel", "Incremental CAPEX per vehicle vs diesel", "đồng", "VND"],
];
const EXCLUDES_EN = ["charging and other downtime", "maintenance", "financing costs (interest, fees)", "residual value of old and new vehicles"];

const SECTIONS: [string, string][] = [
  ["Hồ sơ doanh nghiệp", "Company profile"], ["Baseline đội xe", "Fleet baseline"], ["Baseline phát thải kèm DQI (CSV + PDF báo cáo)", "Emission baseline with DQI (CSV + PDF report)"],
  ["Kế hoạch đầu tư (input kịch bản)", "Investment plan (scenario inputs)"], ["Kết quả kịch bản", "Scenario results"],
  ["Chứng từ nguồn (tệp đã nhập, SHA-256)", "Source documents (imported files, SHA-256)"],
  ["Đối chiếu loại hình dự án xanh (QĐ 46/2026 Phụ lục I Mục B, QĐ 21/2025, TT 17/2022 sửa bởi TT 35/2026)", "Green project taxonomy mapping (Decision 46/2026 Annex I Section B, Decision 21/2025, Circular 17/2022 as amended by Circular 35/2026)"],
  ["Manifest: phiên bản, SHA-256 từng tệp", "Manifest: versions, SHA-256 of every file"],
];

export default function ReadinessPage() {
  const { translate } = useI18n();
  return (
    <Shell eyebrow={translate("readiness.step-4-financing-dossier")} title={translate("readiness.green-fleet-financing")}
      sub={translate("readiness.fleet-scenario-simulator-and-green")}>
      <Inner />
    </Shell>
  );
}

function Inner() {
  const { tick, me, refresh } = useApp();
  const { translate, tr, lang } = useI18n();
  const { data: defaults } = useApi<any>("/scenario/defaults", [tick]);
  const { data: reports } = useApi<any[]>("/reports", [tick]);
  const { data: dash } = useApi<any>("/dashboard", [tick]);
  const { data: packs } = useApi<any[]>("/packs", [tick]);
  const [f, setF] = useState<Record<string, string> | null>(null);
  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState<LocalizedText | null>(null);
  const [busy, setBusy] = useState("");
  const [hash, setHash] = useState("");
  useEffect(() => {
    if (defaults && !f) setF(Object.fromEntries([...FIELDS, ...ECON].map(([k]) => [k, defaults[k] ?? ""])));
  }, [defaults, f]);
  if (!defaults || !reports || !packs || !f) return <Loading />;
  const live = reports.filter((r) => r.status !== "SUPERSEDED");
  const owner = me?.role === "OWNER";

  async function simulate(e: React.FormEvent) {
    e.preventDefault();
    setBusy("sim");
    setErr(null);
    try {
      setRes(await api("/scenario", { json: f }));
    } catch (x) {
      setErr(errorMessage(x));
      setRes(null);
    } finally {
      setBusy("");
    }
  }
  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setErr(null);
    try {
      await fn();
    } catch (x) {
      setErr(errorMessage(x));
    } finally {
      setBusy("");
    }
  }
  const draft = (id: number) => run(`p${id}`, async () => setHash((await download(`/reports/${id}/readiness-pack.zip`, "readiness-pack-ban-nhap.zip")) ?? ""));
  const freeze = (id: number) => run(`f${id}`, async () => { await api(`/reports/${id}/packs`, { method: "POST" }); refresh(); });
  const frozen = (id: number) => run(`z${id}`, async () => setHash((await download(`/packs/${id}/pack.zip`, "readiness-pack.zip")) ?? ""));

  return (
    <>
      <Card className="flex flex-col gap-4 !p-5">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 text-[18px] font-bold">{translate("readiness.scenario-replace-diesel-vehicles-with")}</h2>
          <p className="m-0 text-[14px] text-muted">{translate("readiness.calculated-only-from-the-fields")}{" "}
            {defaults.basis?.length ? (lang === "en" ? "Prefilled from your calculated data (editable)." : `Gợi ý sẵn: ${defaults.basis.join("; ")}.`) : translate("readiness.no-calculated-period-yet-so")}</p>
        </div>
        <form onSubmit={simulate} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {FIELDS.map(([k, vi, en, uvi, uen]) => (
            <Field key={k} label={`${tr(vi, en)} (${tr(uvi, uen)})`}>
              <input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} inputMode="decimal" className={inputCls} />
            </Field>
          ))}
          <p className="m-0 text-[13.5px] font-semibold sm:col-span-2 lg:col-span-4">{translate("readiness.energy-cost-payback-optional-fill")}</p>
          {ECON.map(([k, vi, en, uvi, uen]) => (
            <Field key={k} label={`${tr(vi, en)} (${tr(uvi, uen)})`}>
              <input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} inputMode="decimal" className={inputCls} />
            </Field>
          ))}
          <div className="flex items-end sm:col-span-2 lg:col-span-4">
            <Button type="submit" busy={busy === "sim"}>{translate("readiness.run-scenario")}</Button>
          </div>
        </form>
        {err && <Notice tone="bad">{tr(...err)}</Notice>}
        {res && (
          <div className="flex flex-col gap-3">
            <p className="m-0 rounded-[10px] bg-warn-soft px-4 py-2 text-[14px] font-semibold">{tr(res.label, "SCENARIO: an estimate from your inputs, not a measurement or a commitment.")}</p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Kpi label={translate("readiness.baseline-diesel")} value={`${vn(Number(res.baseline_kgco2e_per_year) / 1000, 1)} t`} sub={translate("readiness.tco2e-year")} />
              <Kpi label={translate("readiness.scenario-ev")} value={`${vn(Number(res.scenario_kgco2e_per_year) / 1000, 1)} t`} sub={translate("readiness.tco2e-year")} />
              <Kpi label={translate("readiness.reduction-e")} value={`${vn(Number(res.delta_kgco2e_per_year) / 1000, 1)} t`}
                sub={translate("readiness.range-to-t", vn(res.delta_pct), vn(Number(res.delta_range_kgco2e[0]) / 1000, 1), vn(Number(res.delta_range_kgco2e[1]) / 1000, 1))} />
              <Kpi label={translate("readiness.capital-expenditure-capex")} value={translate("readiness.vnd-bn", vn(Number(res.capex_total_vnd) / 1e9, 2))}
                sub={res.capex_vnd_per_tco2e_year ? translate("readiness.vnd-m-per-tco2e-reduced", vn(Number(res.capex_vnd_per_tco2e_year) / 1e6, 1)) : translate("readiness.no-reduction-under-these-assumptions")} />
            </div>
            {res.economics && (
              <div className="flex flex-col gap-2 rounded-[10px] bg-page px-4 py-3">
                <p className="m-0 text-[14px] font-semibold">{tr(res.economics.label, "Payback on energy cost only: a screening aid, not an investment appraisal or a credit decision")}</p>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Kpi label={translate("readiness.diesel-cost-year")} value={translate("readiness.vnd-m", vn(Number(res.economics.diesel_cost_vnd_per_year) / 1e6, 0))} />
                  {res.economics.cases.map((c: any) => (
                    <Kpi key={c.electricity_price_vnd_per_kwh} label={translate("readiness.electricity-vnd-kwh", vn(c.electricity_price_vnd_per_kwh, 0))}
                      value={c.payback_years ? translate("readiness.years", vn(c.payback_years, 2)) : translate("readiness.no-payback")}
                      sub={translate("readiness.saving-vnd-m-year", vn(Number(c.energy_saving_vnd_per_year) / 1e6, 0))} />
                  ))}
                </div>
                <p className="m-0 text-[13px] text-muted">{translate("readiness.excludes")}: {(lang === "en" ? EXCLUDES_EN : res.economics.excludes).join("; ")}. {translate("readiness.savings-0-means-no-finite")}</p>
              </div>
            )}
            <ul className="m-0 pl-5 text-[13.5px] text-muted">{res.assumptions.map((a: string) => <li key={a}>{scenarioAssumption(a, lang)}</li>)}</ul>
            <p className="m-0 text-[13px] text-muted">{translate("readiness.these-inputs-were-saved-as")}</p>
          </div>
        )}
      </Card>

      {dash?.latest?.improvement_plan?.length > 0 && (
        <Card className="flex flex-col gap-3 !p-5">
          <h2 className="m-0 text-[18px] font-bold">{translate("readiness.improvement-plan")}</h2>
          <p className="m-0 text-[13.5px] text-muted">{translate("readiness.based-on-data-each-suggestion", monthLabel(dash.latest.period))}</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {dash.latest.improvement_plan.map((item: any, i: number) => {
              const x = improvementText(item, lang);
              return <li key={i} className="rounded-[10px] bg-page px-4 py-2.5 text-[14px]"><b>{x.topic}.</b> <span className="text-muted">{translate("readiness.signal")}: {x.signal}.</span> {x.suggestion}</li>;
            })}
          </ul>
        </Card>
      )}

      <Card className="flex flex-col gap-4 !p-5">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 text-[18px] font-bold">Green Fleet Financing Readiness Pack</h2>
          <p className="m-0 text-[14px] text-muted">{translate("readiness.a-zip-with-8-sections")}</p>
          {owner && live.some((r) => r.status === "DRAFT") && <p className="m-0 text-sm text-muted">
            {translate("readiness.to-freeze-a-draft-open")}<Link href="/reports">{translate("readiness.reports")}</Link>{translate("readiness.and-select-submit-for-review")}
          </p>}
        </div>
        <ol className="m-0 grid gap-1 pl-5 text-[14px] md:grid-cols-2">{SECTIONS.map(([vi, en]) => <li key={vi}>{tr(vi, en)}</li>)}</ol>
        {live.length === 0 ? <Notice>{translate("readiness.a-report-is-needed-first")} <Link href="/reports">{translate("readiness.calculate-and-create-a-report")}</Link>.</Notice> : (
          <div className="flex flex-col gap-2">
            {live.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-[10px] bg-page px-4 py-2.5">
                <b>{monthLabel(r.period)} · {translate("readiness.version")} {r.version}</b><StateBadge s={r.status} />
                <div className="ml-auto flex flex-wrap gap-2">
                  <Button variant="ghost" busy={busy === `p${r.id}`} onClick={() => draft(r.id)}>{translate("readiness.download-draft")}</Button>
                  {owner && (r.status === "REVIEW" || r.status === "PUBLISHED") && (
                    <Button busy={busy === `f${r.id}`} onClick={() => freeze(r.id)}>{translate("readiness.freeze-pack")}</Button>
                  )}
                </div>
              </div>
            ))}
            {!owner && <p className="m-0 text-[13px] text-muted">{translate("readiness.only-the-owner-can-freeze")}</p>}
            {packs.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="m-0 mt-2 text-[15px] font-bold">{translate("readiness.frozen-packs")}</h3>
                {packs.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-[10px] bg-page px-4 py-2.5">
                    <b>{monthLabel(p.period)} · {translate("readiness.pack")} v{p.version}</b><StateBadge s={p.status} />
                    <span className={`text-[13px] ${p.external_ok ? "text-brand-ink" : "text-bad"}`}>
                      {p.external_ok ? translate("readiness.usable-externally") : translate("readiness.internal-review-only", p.blockers.join(", "))}
                    </span>
                    <span className="font-mono text-[12px] text-muted" title={p.zip_sha256}>{p.zip_sha256.slice(0, 12)}…</span>
                    <Button className="ml-auto" busy={busy === `z${p.id}`} onClick={() => frozen(p.id)}>{translate("readiness.download-frozen-pack")}</Button>
                  </div>
                ))}
              </div>
            )}
            {hash && <p className="m-0 text-[13px] text-muted">{translate("readiness.downloaded-pack-sha-256")} <span className="font-mono">{hash}</span></p>}
          </div>
        )}
        <p className="m-0 text-[12.5px] text-muted">{translate("readiness.the-pack-contains-no-credit")}</p>
      </Card>
      <PackHandoff packs={packs} />
    </>
  );
}
