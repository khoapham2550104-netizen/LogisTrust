"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Kpi, StateBadge } from "@/components/bits";
import { Shell } from "@/components/Shell";
import { PackHandoff } from "@/components/PackHandoff";
import { Button, Card, Field, inputCls, Loading, Notice } from "@/components/ui";
import { api, download, errorText } from "@/lib/api";
import { useApp } from "@/lib/app";
import { monthLabel, vn } from "@/lib/fmt";
import { useApi } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";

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
  const { tr } = useI18n();
  return (
    <Shell eyebrow={tr("Bước 4 · Hồ sơ tài trợ", "Step 4 · Financing dossier")} title={tr("Tài trợ đội xe xanh", "Green fleet financing")}
      sub={tr("Fleet Scenario Simulator và Green Fleet Financing Readiness Pack. LogisTrust chỉ chuẩn bị dữ liệu; ngân hàng và cơ quan có thẩm quyền tự xác nhận dự án xanh và quyết định cho vay.",
        "Fleet Scenario Simulator and Green Fleet Financing Readiness Pack. LogisTrust only prepares the data; banks and competent authorities confirm green eligibility and make lending decisions.")}>
      <Inner />
    </Shell>
  );
}

function Inner() {
  const { tick, me, refresh } = useApp();
  const { tr, lang } = useI18n();
  const { data: defaults } = useApi<any>("/scenario/defaults", [tick]);
  const { data: reports } = useApi<any[]>("/reports", [tick]);
  const { data: dash } = useApi<any>("/dashboard", [tick]);
  const { data: packs } = useApi<any[]>("/packs", [tick]);
  const [f, setF] = useState<Record<string, string> | null>(null);
  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState("");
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
    setErr("");
    try {
      setRes(await api("/scenario", { json: f }));
    } catch (x) {
      setErr(errorText(x));
      setRes(null);
    } finally {
      setBusy("");
    }
  }
  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setErr("");
    try {
      await fn();
    } catch (x) {
      setErr(errorText(x));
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
          <h2 className="m-0 text-[18px] font-bold">{tr("Kịch bản: thay xe diesel bằng xe điện", "Scenario: replace diesel vehicles with EVs")}</h2>
          <p className="m-0 text-[14px] text-muted">{tr("Chỉ tính từ các ô dưới đây; thiếu ô bắt buộc thì không chạy.", "Calculated only from the fields below; it will not run with a required field missing.")}{" "}
            {defaults.basis?.length ? (lang === "en" ? "Prefilled from your calculated data (editable)." : `Gợi ý sẵn: ${defaults.basis.join("; ")}.`) : tr("Chưa có kỳ đã tính nên chưa có gợi ý sẵn.", "No calculated period yet, so nothing is prefilled.")}</p>
        </div>
        <form onSubmit={simulate} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FIELDS.map(([k, vi, en, uvi, uen]) => (
            <Field key={k} label={`${tr(vi, en)} (${tr(uvi, uen)})`}>
              <input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} inputMode="decimal" className={inputCls} />
            </Field>
          ))}
          <p className="m-0 text-[13.5px] font-semibold sm:col-span-2 lg:col-span-4">{tr("Hoàn vốn theo chi phí năng lượng (tuỳ chọn, nhập đủ 3 ô đầu hoặc để trống cả 4)", "Energy-cost payback (optional: fill the first three or leave all four empty)")}</p>
          {ECON.map(([k, vi, en, uvi, uen]) => (
            <Field key={k} label={`${tr(vi, en)} (${tr(uvi, uen)})`}>
              <input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} inputMode="decimal" className={inputCls} />
            </Field>
          ))}
          <div className="flex items-end sm:col-span-2 lg:col-span-4">
            <Button type="submit" busy={busy === "sim"}>{tr("Chạy kịch bản", "Run scenario")}</Button>
          </div>
        </form>
        {err && <Notice tone="bad">{err}</Notice>}
        {res && (
          <div className="flex flex-col gap-3">
            <p className="m-0 rounded-[10px] bg-warn-soft px-4 py-2 text-[14px] font-semibold">{tr(res.label, "SCENARIO: an estimate from your inputs, not a measurement or a commitment.")}</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Kpi label="Baseline (diesel)" value={`${vn(Number(res.baseline_kgco2e_per_year) / 1000, 1)} t`} sub={tr("tCO2e/năm", "tCO2e/year")} />
              <Kpi label={tr("Kịch bản (xe điện)", "Scenario (EV)")} value={`${vn(Number(res.scenario_kgco2e_per_year) / 1000, 1)} t`} sub={tr("tCO2e/năm", "tCO2e/year")} />
              <Kpi label={tr("Giảm (ΔE)", "Reduction (ΔE)")} value={`${vn(Number(res.delta_kgco2e_per_year) / 1000, 1)} t`}
                sub={tr(`${vn(res.delta_pct)}% · khoảng ${vn(Number(res.delta_range_kgco2e[0]) / 1000, 1)} đến ${vn(Number(res.delta_range_kgco2e[1]) / 1000, 1)} t`, `${vn(res.delta_pct)}% · range ${vn(Number(res.delta_range_kgco2e[0]) / 1000, 1)} to ${vn(Number(res.delta_range_kgco2e[1]) / 1000, 1)} t`)} />
              <Kpi label="CAPEX" value={tr(`${vn(Number(res.capex_total_vnd) / 1e9, 2)} tỷ`, `VND ${vn(Number(res.capex_total_vnd) / 1e9, 2)} bn`)}
                sub={res.capex_vnd_per_tco2e_year ? tr(`${vn(Number(res.capex_vnd_per_tco2e_year) / 1e6, 1)} triệu đồng cho mỗi tCO2e giảm/năm`, `VND ${vn(Number(res.capex_vnd_per_tco2e_year) / 1e6, 1)} m per tCO2e reduced per year`) : tr("Không giảm được phát thải với giả định này", "No reduction under these assumptions")} />
            </div>
            {res.economics && (
              <div className="flex flex-col gap-2 rounded-[10px] bg-page px-4 py-3">
                <p className="m-0 text-[14px] font-semibold">{tr(res.economics.label, "Payback on energy cost only: a screening aid, not an investment appraisal or a credit decision")}</p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Kpi label={tr("Chi phí diesel/năm", "Diesel cost/year")} value={tr(`${vn(Number(res.economics.diesel_cost_vnd_per_year) / 1e6, 0)} triệu`, `VND ${vn(Number(res.economics.diesel_cost_vnd_per_year) / 1e6, 0)} m`)} />
                  {res.economics.cases.map((c: any) => (
                    <Kpi key={c.electricity_price_vnd_per_kwh} label={tr(`Điện ${vn(c.electricity_price_vnd_per_kwh, 0)} đ/kWh`, `Electricity VND ${vn(c.electricity_price_vnd_per_kwh, 0)}/kWh`)}
                      value={c.payback_years ? tr(`${vn(c.payback_years, 2)} năm`, `${vn(c.payback_years, 2)} years`) : tr("Không hoàn vốn", "No payback")}
                      sub={tr(`Tiết kiệm ${vn(Number(c.energy_saving_vnd_per_year) / 1e6, 0)} triệu/năm`, `Saving VND ${vn(Number(c.energy_saving_vnd_per_year) / 1e6, 0)} m/year`)} />
                  ))}
                </div>
                <p className="m-0 text-[13px] text-muted">{tr("Chưa tính", "Excludes")}: {(lang === "en" ? EXCLUDES_EN : res.economics.excludes).join("; ")}. {tr("Tiết kiệm ≤ 0 thì không có thời gian hoàn vốn hữu hạn.", "Savings ≤ 0 means no finite payback.")}</p>
              </div>
            )}
            {lang !== "en" && <ul className="m-0 pl-5 text-[13.5px] text-muted">{res.assumptions.map((a: string) => <li key={a}>{a}</li>)}</ul>}
            <p className="m-0 text-[13px] text-muted">{tr("Đã lưu input này làm “kế hoạch đầu tư” trong Readiness Pack.", "These inputs were saved as the “investment plan” in the Readiness Pack.")}</p>
          </div>
        )}
      </Card>

      {dash?.latest?.improvement_plan?.length > 0 && (
        <Card className="flex flex-col gap-3 !p-5">
          <h2 className="m-0 text-[18px] font-bold">{tr("Kế hoạch cải thiện", "Improvement plan")}</h2>
          <p className="m-0 text-[13.5px] text-muted">{tr(`Theo dữ liệu kỳ ${monthLabel(dash.latest.period)}. Mỗi gợi ý gắn với một tín hiệu đo được; không hứa mức tiết kiệm.`, `Based on ${monthLabel(dash.latest.period)} data. Each suggestion is tied to a measured signal; no savings are promised.`)}{lang === "en" ? " Suggestions are written by the server in Vietnamese." : ""}</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {dash.latest.improvement_plan.map((x: any, i: number) => (
              <li key={i} className="rounded-[10px] bg-page px-4 py-2.5 text-[14px]"><b>{x.topic}.</b> <span className="text-muted">{tr("Tín hiệu", "Signal")}: {x.signal}.</span> {x.suggestion}</li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="flex flex-col gap-4 !p-5">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 text-[18px] font-bold">Green Fleet Financing Readiness Pack</h2>
          <p className="m-0 text-[14px] text-muted">{tr("Gói ZIP gồm 8 phần kèm manifest SHA-256 từng tệp. Bản nháp dựng lại từ dữ liệu hiện tại mỗi lần tải nên có thể đổi. Owner “chốt gói” để có phiên bản bất biến: sửa hồ sơ hay đội xe sau đó không làm đổi gói đã chốt. Chưa chia sẻ trực tiếp cho ngân hàng; doanh nghiệp tự gửi gói.", "A ZIP with 8 sections and a SHA-256 manifest of every file. The draft is rebuilt from current data on every download, so it can change. The owner “freezes” a pack to get an immutable version: later profile or fleet edits do not change it. No direct bank sharing yet; the company sends the pack itself.")}</p>
          {owner && live.some((r) => r.status === "DRAFT") && <p className="m-0 text-sm text-muted">
            {tr("Để chốt bản nháp, mở ", "To freeze a draft, open ")}<Link href="/reports">{tr("Tính và báo cáo", "Reports")}</Link>{tr(" và chọn Gửi duyệt.", " and select Submit for review.")}
          </p>}
        </div>
        <ol className="m-0 grid gap-1 pl-5 text-[14px] md:grid-cols-2">{SECTIONS.map(([vi, en]) => <li key={vi}>{tr(vi, en)}</li>)}</ol>
        {live.length === 0 ? <Notice>{tr("Cần một báo cáo trước.", "A report is needed first.")} <Link href="/reports">{tr("Tính và tạo báo cáo", "Calculate and create a report")}</Link>.</Notice> : (
          <div className="flex flex-col gap-2">
            {live.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-[10px] bg-page px-4 py-2.5">
                <b>{monthLabel(r.period)} · {tr("phiên bản", "version")} {r.version}</b><StateBadge s={r.status} />
                <div className="ml-auto flex flex-wrap gap-2">
                  <Button variant="ghost" busy={busy === `p${r.id}`} onClick={() => draft(r.id)}>{tr("Tải bản nháp", "Download draft")}</Button>
                  {owner && (r.status === "REVIEW" || r.status === "PUBLISHED") && (
                    <Button busy={busy === `f${r.id}`} onClick={() => freeze(r.id)}>{tr("Chốt gói", "Freeze pack")}</Button>
                  )}
                </div>
              </div>
            ))}
            {!owner && <p className="m-0 text-[13px] text-muted">{tr("Chỉ Owner chốt được gói.", "Only the owner can freeze a pack.")}</p>}
            {packs.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="m-0 mt-2 text-[15px] font-bold">{tr("Gói đã chốt", "Frozen packs")}</h3>
                {packs.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-[10px] bg-page px-4 py-2.5">
                    <b>{monthLabel(p.period)} · {tr("gói", "pack")} v{p.version}</b><StateBadge s={p.status} />
                    <span className={`text-[13px] ${p.external_ok ? "text-brand" : "text-bad"}`}>
                      {p.external_ok ? tr("Dùng được bên ngoài", "Usable externally") : tr(`Chỉ rà soát nội bộ: ${p.blockers.join(", ")}`, `Internal review only: ${p.blockers.join(", ")}`)}
                    </span>
                    <span className="font-mono text-[12px] text-muted" title={p.zip_sha256}>{p.zip_sha256.slice(0, 12)}…</span>
                    <Button className="ml-auto" busy={busy === `z${p.id}`} onClick={() => frozen(p.id)}>{tr("Tải gói đã chốt", "Download frozen pack")}</Button>
                  </div>
                ))}
              </div>
            )}
            {hash && <p className="m-0 text-[13px] text-muted">{tr("Đã tải. SHA-256 của gói:", "Downloaded. Pack SHA-256:")} <span className="font-mono">{hash}</span></p>}
          </div>
        )}
        <p className="m-0 text-[12.5px] text-muted">{tr("Gói không chứa kết luận tín dụng và không dùng cụm “đủ điều kiện vay”. Báo cáo dùng hệ số TEST sẽ mang nhãn TEST / ILLUSTRATIVE ONLY.", "The pack contains no credit conclusion and never states loan eligibility. Reports using TEST factors carry the TEST / ILLUSTRATIVE ONLY label.")}</p>
      </Card>
      <PackHandoff packs={packs} />
    </>
  );
}
