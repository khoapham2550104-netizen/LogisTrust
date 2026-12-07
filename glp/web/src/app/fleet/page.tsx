"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { Table } from "@/components/bits";
import { Shell } from "@/components/Shell";
import { Button, Card, Field, inputCls, Loading, Notice } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useApp } from "@/lib/app";
import { useApi } from "@/lib/hooks";
import { message, useI18n, type LocalizedText } from "@/lib/i18n";

/** Nhãn danh mục bằng tiếng Anh (máy chủ trả tiếng Việt). */
const VT_EN: Record<string, string> = { VAN: "Van / very light truck", TRUCK_LIGHT: "Light truck (under 3.5 t)", TRUCK_MEDIUM: "Medium truck (3.5–15 t)", TRUCK_HEAVY: "Heavy truck (over 15 t)", TRACTOR: "Tractor unit / semi-trailer" };
const FT_EN: Record<string, string> = { DIESEL: "Diesel", ELECTRIC: "Electric", GASOLINE: "Gasoline" };

export default function FleetPage() {
  const { translate } = useI18n();
  return (
    <Shell eyebrow={translate("fleet.master-data")} title={translate("fleet.fleet")}
      sub={translate("fleet.vehicle-register-with-controlled-vehicle")}>
      <Inner />
    </Shell>
  );
}

const EMPTY = { plate: "", vehicle_type: "TRUCK_HEAVY", payload_t: "", fuel_type: "DIESEL", year: "", ownership: "OWNED", rate_per_100km: "" };

function Inner() {
  const { tick, refresh } = useApp();
  const { translate, tr, lang } = useI18n();
  const { data: meta } = useApi<any>("/meta");
  const { data: list } = useApi<any[]>("/vehicles", [tick]);
  const [f, setF] = useState(EMPTY);
  const [msg, setMsg] = useState<{ ok: boolean; text: LocalizedText } | null>(null);
  if (!meta || !list) return <Loading />;
  const vt = (k: string) => (lang === "en" ? VT_EN[k] ?? k : meta.vehicle_types[k]);
  const ft = (k: string) => (lang === "en" ? FT_EN[k] ?? k : meta.fuel_types[k]);
  async function add(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/vehicles", { json: f });
      setF(EMPTY);
      setMsg({ ok: true, text: message("fleet.vehicle-added") });
      refresh();
    } catch (x) {
      setMsg({ ok: false, text: errorMessage(x) });
    }
  }
  const up = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <>
      {list.length === 0 ? <Notice>{translate("fleet.no-vehicles-yet-import-vehicles")}</Notice> : (
        <Table head={[translate("fleet.plate"), translate("fleet.type"), translate("fleet.design-payload"), translate("fleet.fuel"), translate("fleet.year"), translate("fleet.ownership"), translate("fleet.verified-consumption-rate"), translate("admin.status")]}>
          {list.map((v) => (
            <tr key={v.id}>
              <td className="whitespace-nowrap font-semibold">{v.plate}</td><td>{vt(v.vehicle_type)}</td><td>{v.payload_t} t</td><td>{ft(v.fuel_type)}</td>
              <td>{v.year ?? "—"}</td><td>{v.ownership}</td><td>{v.rate_per_100km ? `${v.rate_per_100km} ${v.fuel_type === "ELECTRIC" ? "kWh" : "L"}/100 km (Tier B)` : "—"}</td><td>{v.status}</td>
            </tr>
          ))}
        </Table>
      )}
      <Card className="!p-5">
        <form onSubmit={add} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <h2 className="m-0 text-[17px] font-bold sm:col-span-2 lg:col-span-4">{translate("fleet.add-vehicle")}</h2>
          <Field label={translate("fleet.plate")}><input required value={f.plate} onChange={up("plate")} className={inputCls} placeholder="51C-123.45" /></Field>
          <Field label={translate("fleet.vehicle-type")}><select value={f.vehicle_type} onChange={up("vehicle_type")} className={inputCls}>{Object.keys(meta.vehicle_types).map((k) => <option key={k} value={k}>{vt(k)}</option>)}</select></Field>
          <Field label={translate("fleet.design-payload-t")}><input required value={f.payload_t} onChange={up("payload_t")} inputMode="decimal" className={inputCls} /></Field>
          <Field label={translate("fleet.fuel")}><select value={f.fuel_type} onChange={up("fuel_type")} className={inputCls}>{Object.keys(meta.fuel_types).map((k) => <option key={k} value={k}>{ft(k)}</option>)}</select></Field>
          <Field label={translate("fleet.year-built")}><input value={f.year} onChange={up("year")} inputMode="numeric" className={inputCls} /></Field>
          <Field label={translate("fleet.ownership")}><select value={f.ownership} onChange={up("ownership")} className={inputCls}><option value="OWNED">{translate("fleet.owned")}</option><option value="LEASED">{translate("fleet.leased")}</option></select></Field>
          <Field label={translate("fleet.verified-consumption-100-km")} hint={translate("fleet.fill-in-only-if-measured")}><input value={f.rate_per_100km} onChange={up("rate_per_100km")} inputMode="decimal" className={inputCls} /></Field>
          <div className="flex items-end gap-3"><Button type="submit">{translate("fleet.add-vehicle")}</Button>{msg && <span className={msg.ok ? "text-[13px] font-semibold text-brand-ink" : "text-[13px] font-semibold text-bad"}>{tr(...msg.text)}</span>}</div>
        </form>
      </Card>
      <Card className="flex flex-col gap-3 !p-5">
        <h2 className="m-0 text-[17px] font-bold">{translate("fleet.consumption-bands-by-vehicle-type")}</h2>
        <p className="m-0 text-[13px] text-muted">{translate("fleet.bands-v1-illustrative-pending-data", meta.bands_version)}</p>
        <Table head={[translate("fleet.vehicle-type"), translate("admin.energy"), translate("fleet.band")]}>
          {meta.bands.map((b: any) => <tr key={b.vehicle_type + b.energy}><td>{vt(b.vehicle_type)}</td><td>{b.energy}</td><td>{b.low}–{b.high} {b.energy === "ELECTRICITY" ? "kWh" : "L"}/100 km</td></tr>)}
        </Table>
      </Card>
    </>
  );
}
