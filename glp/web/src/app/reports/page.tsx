"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { useEffect, useState } from "react";
import { DqiBadge, StateBadge, stateLabel, Table, TestNotice, TierBadge } from "@/components/bits";
import { Shell } from "@/components/Shell";
import { Button, Card, cx, inputCls, Loading, Notice } from "@/components/ui";
import { api, download, errorMessage } from "@/lib/api";
import { dataLabel, exceptionTarget, RULE_EN, sampleText } from "@/lib/display";
import { useApp } from "@/lib/app";
import { dt, kg, monthLabel, short, srcText, vn } from "@/lib/fmt";
import { useApi } from "@/lib/hooks";
import { message, useI18n, type LocalizedText } from "@/lib/i18n";

export default function ReportsPage() {
  const { tr } = useI18n();
  return (
    <Shell eyebrow={tr("Bước 3", "Step 3")} needsPeriod title={tr("Tính & báo cáo", "Calculate & report")}
      sub={tr("Tính khí thải của kỳ đã chọn, xem kết quả và tạo báo cáo.", "Calculate emissions for the selected period, view results and create a report.")}>
      <Inner />
    </Shell>
  );
}

function Inner() {
  const { period, periods, tick, refresh, me } = useApp();
  const { translate, tr, lang } = useI18n();
  const { data: runs } = useApi<any[]>(period ? `/calculation-runs?period=${period}` : null, [tick, period]);
  const { data: reports } = useApi<any[]>(period ? `/reports?period=${period}` : null, [tick, period]);
  const [sel, setSel] = useState<number | null>(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "bad" | "warn"; text: LocalizedText } | null>(null);
  const cur = periods.find((p) => p.period === period);
  useEffect(() => setSel(null), [period]);
  if (!runs || !reports) return <Loading />;
  const selected = sel ?? runs[0]?.id ?? null;

  async function act(key: string, fn: () => Promise<any>, ok?: LocalizedText) {
    setBusy(key);
    setMsg(null);
    try {
      const r = await fn();
      if (ok) setMsg({ tone: "ok", text: ok });
      refresh();
      return r;
    } catch (e) {
      setMsg({ tone: "bad", text: errorMessage(e) });
    } finally {
      setBusy("");
    }
  }
  const run = () => act("run", async () => setSel((await api("/calculation-runs", { json: { period } })).id), message("reports.calculation-finished"));

  return (
    <>
      <Card className="flex flex-wrap items-center justify-between gap-4 !p-5">
        <div className="flex flex-col gap-1">
          <b className="text-[16px]">{tr("Tính khí thải kỳ", "Calculate emissions for")} {monthLabel(period!)}</b>
          <span className="text-[14px] text-muted">
            {cur?.state === "DATA_READY" ? tr("Có thể tính bằng dữ liệu hiện tại.", "You can calculate using the current data.")
              : <>{cur?.blockers ? tr(`Còn ${cur.blockers} chỗ cần xử lý trước khi tính.`, `${cur.blockers} items need attention before calculating.`) : tr("Dữ liệu chưa sẵn sàng để tính.", "The data is not ready to calculate.")} <Link href="/quality">{tr("Xem hồ sơ cần bổ sung", "See what to fix")}</Link>.</>}
          </span>
        </div>
        <Button busy={busy === "run"} disabled={cur?.state !== "DATA_READY"} onClick={run}>{translate("reports.calculate-emissions")}</Button>
      </Card>
      {msg && <Notice tone={msg.tone}>{tr(...msg.text)}</Notice>}

      <Card className="flex flex-col gap-3 !p-5">
        <h2 className="m-0 text-[18px] font-bold">{translate("reports.reports-and-versions")}</h2>
        {reports.length === 0 ? <p className="m-0 text-[14px] text-muted">{translate("reports.no-reports-yet-after-calculating")}</p> : (
          <Table head={[translate("reports.version"), translate("admin.status"), tr("Lần tính", "Calculation"), translate("reports.total"), tr("Chất lượng dữ liệu", "Data quality"), translate("reports.note"), translate("reports.actions")]}>
            {reports.map((r) => (
              <tr key={r.id}>
                <td className="font-semibold">v{r.version}</td><td><StateBadge s={r.status} /></td><td>{r.run_id}</td><td className="whitespace-nowrap">{kg(r.run?.total?.kgco2e)}</td>
                <td><DqiBadge dqi={r.run?.dqi} /></td><td className="max-w-[200px] text-[13px] text-muted">{sampleText(r.note, lang)}</td>
                <td>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-semibold">
                    {r.status === "DRAFT" && <button className="text-brand-ink underline" onClick={() => act(`s${r.id}`, () => api(`/reports/${r.id}/submit`, { method: "POST" }), message("reports.submitted-for-review"))}>{translate("reports.submit-for-review")}</button>}
                    {r.status === "REVIEW" && (me?.role === "OWNER"
                      ? <button className="text-brand-ink underline" onClick={() => act(`p${r.id}`, () => api(`/reports/${r.id}/publish`, { method: "POST" }), message("reports.published"))}>{translate("reports.publish")}</button>
                      : <span className="font-normal text-muted" title={translate("reports.only-the-owner-can-publish")}>{translate("reports.waiting-for-owner-to-publish")}</span>)}
                    <ExportLink rid={r.id} format="pdf" label="PDF" onHash={(h) => setMsg({ tone: "ok", text: message("reports.pdf-downloaded", h) })} />
                    <ExportLink rid={r.id} format="csv" label="CSV" onHash={(h) => setMsg({ tone: "ok", text: message("reports.csv-downloaded", h) })} />
                    <Link href="/readiness#bank-dossier" className="text-brand-ink">{tr("Hồ sơ ngân hàng", "Bank dossier")}</Link>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
        <p className="m-0 text-[12.5px] text-muted">{translate("reports.flow-draft-review-published-a")}</p>
      </Card>

      {runs.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="m-0 text-[18px] font-bold">{translate("reports.calculation-detail")}</h2>
            <select value={selected ?? ""} onChange={(e) => setSel(Number(e.target.value))} className={cx(inputCls, "min-w-0 max-w-full truncate sm:w-auto")} aria-label={translate("reports.select-run")}>
              {runs.map((r) => <option key={r.id} value={r.id}>{translate("reports.run", r.id)} · {dt(r.created_at)} · {stateLabel(r.status, lang)}</option>)}
            </select>
          </div>
          {selected && <RunDetail id={selected} busy={busy} onReport={(note) => act("rep", () => api("/reports", { json: { run_id: selected, note } }), message("reports.report-created"))}
            onReview={() => act("rev", () => api(`/calculation-runs/${selected}/review`, { method: "POST" }), message("reports.run-marked-reviewed"))} />}
        </div>
      )}
    </>
  );
}

function ExportLink({ rid, format, label, onHash }: { rid: number; format: string; label: string; onHash: (h: string) => void }) {
  return <button className="text-brand-ink underline" onClick={async () => { const h = await download(`/reports/${rid}/export?format=${format}`, `bao-cao.${format}`); if (h) onHash(h); }}>{label}</button>;
}

function RunDetail({ id, busy, onReport, onReview }: { id: number; busy: string; onReport: (note: string) => void; onReview: () => void }) {
  const { translate, lang, tr } = useI18n();
  const { tick } = useApp();
  const { data: r } = useApi<any>(`/calculation-runs/${id}`, [tick]);
  const [note, setNote] = useState("");
  const [tab, setTab] = useState("trips");
  if (!r) return <Loading />;
  const res = r.results;
  const s = r.snapshot;
  const freight = tr("Hàng đã chở (tấn × km)", "Freight moved (tonnes × km)");
  const intensity = tr("Phát thải trên 1 tấn hàng đi 1 km (g CO₂e)", "Emissions per tonne-kilometre (g CO₂e)");
  const tabs = [["trips", translate("reports.by-trip")], ["ships", translate("reports.by-waybill")], ["vehicles", translate("reports.by-vehicle")], ...(res.subcontracted ? [["sub", translate("reports.subcontracted")]] : []), ["inputs", translate("reports.frozen-inputs")], ["factors", translate("reports.factors")]];
  return (
    <div className="flex flex-col gap-4">
      <TestNotice show={r.uses_test_factors} />
      <Card className="grid gap-x-6 gap-y-2 !p-5 text-[14px] md:grid-cols-2 [&>div]:min-w-0 [&>div]:break-words">
        <div><span className="text-muted">{translate("admin.status")}:</span> <StateBadge s={r.status} /></div>
        <div><span className="text-muted">{tr("Tổng khí thải", "Total emissions")}</span> · <b>{vn(res.total.kgco2e)} kg CO₂e</b></div>
        <div><span className="text-muted">{freight}</span> · {vn(res.total.tkm, 0)}</div>
        <div><span className="text-muted">{intensity}</span> · {res.total.intensity ? vn(res.total.intensity, 2) : "—"}</div>
        <div><span className="text-muted">{tr("Chất lượng dữ liệu", "Data quality")}</span> · <DqiBadge dqi={r.dqi} /> · {translate("reports.estimated")} {vn(res.total.estimated_share_pct)}%</div>
        <div className="flex flex-wrap items-center gap-2 md:col-span-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={cx(inputCls, "min-w-[220px] flex-1")} placeholder={translate("reports.version-note-e-g-corrected")} />
          <Button busy={busy === "rep"} onClick={() => onReport(note)}>{translate("reports.create-report-from-this-run")}</Button>
          {r.status === "COMPLETED" && <Button variant="secondary" busy={busy === "rev"} onClick={onReview}>{translate("reports.analyst-reviewed-run")}</Button>}
        </div>
        <details className="md:col-span-2">
          <summary className="cursor-pointer font-semibold">{tr("Phương pháp và thông tin đối chiếu", "Method and verification details")}</summary>
          <div className="mt-2 grid gap-x-6 gap-y-2 md:grid-cols-2">
            <div><span className="text-muted">{translate("reports.reproducible")}</span> · {r.reproducible ? <b className="text-brand-ink">{translate("reports.rerun-from-snapshot-matches-result")}</b> : <b className="text-bad">{translate("reports.mismatch")}</b>}</div>
            <div><span className="text-muted">{translate("reports.method")}</span> · {r.method_version} · {translate("methods.boundary")} {r.boundary}</div>
            <div><span className="text-muted">{translate("reports.factor-set")}</span> · {r.factor_set_version}</div>
            <div><span className="text-muted">{translate("reports.snapshot-sha-256")}</span> · <span className="break-all font-mono text-[12.5px]">{short(r.snapshot_hash, 24)}…</span></div>
            <div><span className="text-muted">{translate("reports.result-sha-256")}</span> · <span className="break-all font-mono text-[12.5px]">{short(r.result_hash, 24)}…</span></div>
          </div>
        </details>
      </Card>

      <div role="group" aria-label={translate("reports.calculation-detail-tables")} data-index={tabs.findIndex(([k]) => k === tab)} data-count={tabs.length} className="motion-segments motion-segments-scroll flex overflow-x-auto rounded-control border border-line bg-surface p-0.5">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className="motion-segment min-h-11 rounded-control px-2 text-[13px] font-semibold leading-snug">{l}</button>
        ))}
      </div>
      {tab === "trips" && (
        <Table head={[translate("operations.trip"), translate("operations.vehicle"), tr("Số chặng", "Leg count"), "km", translate("reports.empty-km"), freight, "kg CO₂e", intensity]}>
          {res.by_trip.map((t: any) => <tr key={t.trip_ref}><td className="font-semibold">{t.trip_ref}</td><td>{t.plate}</td><td>{t.legs}</td><td>{vn(t.km)}</td><td>{vn(t.empty_km)}</td><td>{vn(t.tkm, 0)}</td><td>{vn(t.kgco2e, 2)}</td><td>{t.intensity ? vn(t.intensity, 2) : "N/A"}</td></tr>)}
        </Table>
      )}
      {tab === "ships" && (
        <Table head={[translate("operations.waybill"), translate("operations.trip"), translate("operations.customer"), translate("operations.tonnes"), freight, tr("Phần khí thải phân bổ (kg CO₂e)", "Allocated emissions (kg CO₂e)"), intensity]}>
          {res.by_shipment.map((x: any) => <tr key={x.waybill}><td className="font-semibold">{x.waybill}</td><td>{x.trip_ref}</td><td>{x.customer}</td><td>{vn(x.mass_t, 3)}</td><td>{vn(x.tkm, 0)}</td><td>{vn(x.kgco2e, 3)}</td><td>{x.intensity ? vn(x.intensity, 2) : "N/A"}</td></tr>)}
        </Table>
      )}
      {tab === "vehicles" && (
        <Table head={[translate("operations.vehicle"), tr("Cách lấy số liệu", "Source of figures"), translate("operations.quantity"), "km", freight, "kg CO₂e", "kg CO₂e/km", intensity]}>
          {res.by_vehicle.map((v: any) => <tr key={v.plate}><td className="whitespace-nowrap font-semibold">{v.plate}</td><td><TierBadge tier={v.tier} /></td><td>{vn(v.quantity)} {v.unit}</td><td>{vn(v.km)}</td><td>{vn(v.tkm, 0)}</td><td>{vn(v.kgco2e, 2)}</td><td>{vn(v.kg_per_vkm, 3)}</td><td>{v.intensity ? vn(v.intensity, 2) : "N/A"}</td></tr>)}
        </Table>
      )}
      {tab === "sub" && res.subcontracted && (
        <div className="flex flex-col gap-2">
          <Table head={[translate("operations.carrier"), translate("operations.trip"), "km", translate("operations.tonnes"), freight, intensity, "kg CO₂e"]}>
            {res.subcontracted.rows.map((x: any) => <tr key={x.carrier_id + x.trip_ref}><td>{x.carrier_name || x.carrier_id}</td><td>{x.trip_ref}</td><td>{vn(x.km, 0)}</td><td>{vn(x.mass_t)}</td><td>{vn(x.tkm, 0)}</td><td>{x.intensity ? vn(x.intensity, 1) : translate("operations.none")}</td><td>{x.kgco2e ? vn(x.kgco2e, 1) : "—"}</td></tr>)}
          </Table>
          <p className="m-0 text-[13px] text-muted">{translate("reports.total-tkm-kgco2e-for-the", vn(res.subcontracted.tkm, 0), vn(res.subcontracted.kgco2e, 1), vn(res.subcontracted.covered_tkm_pct, 1))}</p>
        </div>
      )}
      {tab === "inputs" && (
        <div className="flex flex-col gap-3">
          <Table head={[translate("operations.vehicle"), translate("operations.data-source"), translate("operations.tier"), translate("operations.quantity"), translate("reports.plausible"), translate("reports.completeness"), translate("reports.traceability"), translate("reports.timeliness")]}>
            {s.activities.map((a: any) => <tr key={a.plate}><td className="whitespace-nowrap font-semibold">{a.plate}</td><td className="text-[13px]">{srcText(a.source)}</td><td><TierBadge tier={a.tier} /></td><td>{vn(a.quantity)} {a.unit}</td><td>{a.plausible ? translate("reports.yes") : <b className="text-bad">{translate("reports.no")}</b>}</td><td>{vn(Number(a.completeness) * 100, 0)}%</td><td>{vn(Number(a.traceable) * 100, 0)}%</td><td>{vn(Number(a.timely) * 100, 0)}%</td></tr>)}
          </Table>
          <Table head={[translate("reports.exceptions-at-freeze-time"), translate("reports.target"), translate("quality.resolution"), translate("quality.reason")]}>
            {s.exceptions.map((e: any, i: number) => <tr key={i}><td>{lang === "en" ? RULE_EN[e.rule_code] ?? RULE_EN[e.rule] ?? e.rule : e.rule}</td><td>{exceptionTarget(e.target, lang)}</td><td>{e.resolution ? dataLabel(e.resolution, lang) : stateLabel(e.status, lang)}</td><td className="text-[13px] text-muted">{e.reason}</td></tr>)}
          </Table>
          <p className="m-0 text-[12.5px] text-muted">{translate("reports.the-snapshot-also-holds-legs", s.legs.length, s.shipments.length)}</p>
        </div>
      )}
      {tab === "factors" && (
        <Table head={[translate("admin.energy"), translate("admin.code"), translate("admin.value"), translate("admin.unit"), translate("admin.boundary"), "TEST", translate("methods.source")]}>
          {Object.entries(s.factors).map(([en, f]: any) => <tr key={en}><td>{dataLabel(en, lang)}</td><td>{f.code} v{f.version}</td><td>{vn(f.value, 6)}</td><td>{f.unit}</td><td>{dataLabel(f.boundary, lang)}</td><td>{f.is_test ? translate("reports.yes-2") : translate("reports.no")}</td><td className="text-[13px] text-muted">{sampleText(f.source, lang)}</td></tr>)}
        </Table>
      )}
    </div>
  );
}
