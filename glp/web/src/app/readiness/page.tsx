"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Kpi, StateBadge } from "@/components/bits";
import { Shell } from "@/components/Shell";
import { PackHandoff } from "@/components/PackHandoff";
import { Button, Card, Field, inputCls, Loading, Notice } from "@/components/ui";
import { ApiError, api, download, errorMessage } from "@/lib/api";
import { useApp } from "@/lib/app";
import { monthLabel, vn } from "@/lib/fmt";
import { useApi } from "@/lib/hooks";
import { useI18n, type LocalizedText } from "@/lib/i18n";
import { improvementText, scenarioAssumption } from "@/lib/display";

const FIELDS: [string, string, string, string, string][] = [
  ["vehicles", "Số xe diesel thay bằng xe điện", "Diesel vehicles replaced by EVs", "xe", "vehicles"],
  ["km_per_year", "Km mỗi xe mỗi năm", "Km per vehicle per year", "km", "km"],
  ["diesel_l_per_100km", "Mức tiêu hao của xe diesel", "Diesel vehicle consumption", "lít/100 km", "L/100 km"],
  ["ev_kwh_per_100km", "Mức tiêu hao của xe điện", "Electric vehicle consumption", "kWh/100 km", "kWh/100 km"],
  ["diesel_ef", "Hệ số khí thải của dầu diesel", "Diesel emission factor", "kg CO₂e/lít", "kg CO₂e/L"],
  ["grid_ef", "Hệ số khí thải của điện lưới", "Grid electricity emission factor", "kg CO₂e/kWh", "kg CO₂e/kWh"],
  ["capex_per_vehicle_vnd", "Giá mỗi xe điện và bộ sạc", "Price of each electric vehicle and charger", "đồng", "VND"],
  ["uncertainty_pct", "Mức tiêu hao có thể dao động", "Possible change in consumption", "±%", "±%"],
];

/* FR6 (tuỳ chọn): đơn giá do người dùng nhập, máy chủ không tự điền giá */
const ECON: [string, string, string, string, string][] = [
  ["diesel_price_vnd_per_l", "Giá diesel", "Diesel price", "đồng/L", "VND/L"],
  ["electricity_price_vnd_per_kwh", "Giá điện", "Electricity price", "đồng/kWh", "VND/kWh"],
  ["electricity_price_high_vnd_per_kwh", "Giá điện nếu tăng", "Higher electricity price", "đồng/kWh", "VND/kWh"],
  ["incremental_capex_per_vehicle_vnd", "Chi phí mua mỗi xe điện cao hơn xe diesel bao nhiêu", "Extra purchase cost per electric vehicle compared with diesel", "đồng", "VND"],
];
const EXCLUDES_EN = ["charging and other downtime", "maintenance", "financing costs (interest, fees)", "residual value of old and new vehicles"];

const SECTIONS: [string, string][] = [
  ["Hồ sơ doanh nghiệp", "Company profile"], ["Thông tin đội xe hiện tại", "Current fleet records"], ["Phát thải hiện tại và điểm chất lượng dữ liệu (CSV và PDF)", "Current emissions and data quality score (CSV and PDF)"],
  ["Kế hoạch đầu tư và số liệu dùng để tính", "Investment plan and assumptions"], ["Kết quả thử xe điện", "Electric vehicle scenario results"],
  ["Chứng từ gốc đã tải lên", "Uploaded source documents"],
  ["Đối chiếu loại hình dự án xanh (QĐ 46/2026 Phụ lục I Mục B, QĐ 21/2025, TT 17/2022 sửa bởi TT 35/2026)", "Green project taxonomy mapping (Decision 46/2026 Annex I Section B, Decision 21/2025, Circular 17/2022 as amended by Circular 35/2026)"],
  ["Danh mục tệp kèm thông tin đối chiếu", "File list with verification information"],
];
const BANK_ISSUE: Record<string, LocalizedText> = {
  report_not_published: ["Báo cáo chưa phát hành", "The report has not been published"],
  test_factors: ["Kết quả còn dùng hệ số minh họa", "The results still use illustrative factors"],
  pdf_failed: ["Chưa tạo được PDF", "The PDF could not be created"],
};

function scenarioError(error: unknown): LocalizedText {
  if (!(error instanceof ApiError)) return errorMessage(error);
  if (error.body?.code === "missing_inputs") {
    const keys = String(error.body.message ?? "").split(":").at(-1)?.trim().split(/,\s*/) ?? [];
    const required = [...FIELDS, ...ECON].filter(([key]) => keys.includes(key));
    if (required.length) {
      return [
        `Bổ sung các ô còn thiếu · ${required.map(([, vi]) => vi).join(", ")}.`,
        `Complete the missing fields · ${required.map(([, , en]) => en).join(", ")}.`,
      ];
    }
    return ["Điền đủ các ô cần thiết để tính phương án đổi xe.", "Complete the required fields to compare replacement vehicles."];
  }
  if (error.body?.code === "bad_inputs") {
    return ["Kiểm tra lại các ô số. Số xe phải lớn hơn 0, đơn giá và chi phí tăng thêm phải từ 0 trở lên.", "Check the numeric fields. Vehicle count must be above zero, and prices and extra costs must be zero or greater."];
  }
  return errorMessage(error);
}

export default function ReadinessPage() {
  const { tr } = useI18n();
  return (
    <Shell eyebrow={tr("Bước 4", "Step 4")} title={tr("Thử xe điện", "Try electric vehicles")}
      sub={tr("So sánh chi phí và khí thải khi thay xe diesel bằng xe điện. Chuẩn bị hồ sơ ngân hàng khi đã có báo cáo.", "Compare costs and emissions when replacing diesel vehicles with electric ones. Prepare the bank dossier once a report is ready.")}>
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
      setErr(scenarioError(x));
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
            {defaults.basis?.length ? tr("Một số ô được điền sẵn từ dữ liệu đã tính. Bạn có thể sửa theo đội xe của mình.", "Some fields are prefilled from calculated data. Adjust them for your own fleet.") : translate("readiness.no-calculated-period-yet-so")}</p>
        </div>
        <form onSubmit={simulate} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {FIELDS.map(([k, vi, en, uvi, uen]) => (
            <Field key={k} label={`${tr(vi, en)} (${tr(uvi, uen)})`}>
              <input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} inputMode="decimal" className={inputCls} />
            </Field>
          ))}
          <p className="m-0 text-[13.5px] font-semibold sm:col-span-2 xl:col-span-4">{tr("Nếu muốn tính thời gian hoàn vốn, điền giá dầu, giá điện và chi phí mua xe tăng thêm. Giá điện nếu tăng là tùy chọn.", "To estimate payback, enter diesel price, electricity price and the extra purchase cost. A higher electricity price is optional.")}</p>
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
            <p className="m-0 rounded-[10px] bg-warn-soft px-4 py-2 text-[14px] font-semibold">{tr("Kết quả ước tính dựa trên số liệu bạn nhập.", "Estimated results based on the figures you entered.")}</p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Kpi label={translate("readiness.baseline-diesel")} value={`${vn(Number(res.baseline_kgco2e_per_year) / 1000, 1)} t`} sub={translate("readiness.tco2e-year")} />
              <Kpi label={translate("readiness.scenario-ev")} value={`${vn(Number(res.scenario_kgco2e_per_year) / 1000, 1)} t`} sub={translate("readiness.tco2e-year")} />
              <Kpi label={translate("readiness.reduction-e")} value={`${vn(Number(res.delta_kgco2e_per_year) / 1000, 1)} t`}
                sub={translate("readiness.range-to-t", vn(res.delta_pct), vn(Number(res.delta_range_kgco2e[0]) / 1000, 1), vn(Number(res.delta_range_kgco2e[1]) / 1000, 1))} />
              <Kpi label={tr("Tổng chi phí mua xe và bộ sạc", "Total vehicle and charger cost")} value={translate("readiness.vnd-bn", vn(Number(res.capex_total_vnd) / 1e9, 2))}
                sub={res.capex_vnd_per_tco2e_year ? translate("readiness.vnd-m-per-tco2e-reduced", vn(Number(res.capex_vnd_per_tco2e_year) / 1e6, 1)) : translate("readiness.no-reduction-under-these-assumptions")} />
            </div>
            {res.economics && (
              <div className="flex flex-col gap-2 rounded-[10px] bg-page px-4 py-3">
                <p className="m-0 text-[14px] font-semibold">{tr("Thời gian hoàn vốn dựa trên mức tiết kiệm tiền dầu và điện.", "Payback period based on fuel and electricity savings.")}</p>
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

      <Card id="bank-dossier" className="flex scroll-mt-24 flex-col gap-4 !p-5">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 text-[18px] font-bold">{tr("Hồ sơ ngân hàng", "Bank dossier")}</h2>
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
                    <Button busy={busy === `f${r.id}`} onClick={() => freeze(r.id)}>{tr("Chốt hồ sơ", "Finalise dossier")}</Button>
                  )}
                </div>
              </div>
            ))}
            {!owner && <p className="m-0 text-[13px] text-muted">{translate("readiness.only-the-owner-can-freeze")}</p>}
            {packs.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="m-0 mt-2 text-[15px] font-bold">{tr("Hồ sơ đã chốt", "Finalised dossiers")}</h3>
                {packs.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-[10px] bg-page px-4 py-2.5">
                    <b>{monthLabel(p.period)} · {tr("Hồ sơ", "Dossier")} v{p.version}</b><StateBadge s={p.status} />
                    <span className={`text-[13px] ${p.external_ok ? "text-brand-ink" : "text-bad"}`}>
                      {p.external_ok ? translate("readiness.usable-externally") : translate("readiness.internal-review-only", p.blockers.map((code: string) => tr(...(BANK_ISSUE[code] ?? ["Cần kiểm tra hồ sơ", "The dossier needs review"]))).join(" · "))}
                    </span>
                    <details className="text-xs text-muted">
                      <summary className="cursor-pointer">{tr("Đối chiếu tệp", "Verify file")}</summary>
                      <span className="break-all font-mono" title={p.zip_sha256}>{p.zip_sha256}</span>
                    </details>
                    <Button className="ml-auto" busy={busy === `z${p.id}`} onClick={() => frozen(p.id)}>{tr("Tải hồ sơ đã chốt", "Download finalised dossier")}</Button>
                  </div>
                ))}
              </div>
            )}
            {hash && <details className="text-[13px] text-muted">
              <summary className="cursor-pointer font-medium">{tr("Đã tải hồ sơ · Thông tin đối chiếu", "Dossier downloaded · Verification details")}</summary>
              <p className="m-0">{translate("readiness.downloaded-pack-sha-256")} <span className="break-all font-mono">{hash}</span></p>
            </details>}
          </div>
        )}
        <p className="m-0 text-[12.5px] text-muted">{translate("readiness.the-pack-contains-no-credit")}</p>
      </Card>
      <PackHandoff packs={packs} />
    </>
  );
}
