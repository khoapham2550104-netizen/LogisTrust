"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Table, TierBadge } from "@/components/bits";
import { Ico } from "@/components/icons";
import { Shell } from "@/components/Shell";
import { Badge, Card, Loading, Notice } from "@/components/ui";
import { errorText } from "@/lib/api";
import { dataLabel } from "@/lib/display";
import { useApp } from "@/lib/app";
import { srcText, vn } from "@/lib/fmt";
import { useApi } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";

const KIND: Record<string, [string, string]> = {
  PURCHASE: ["Mua", "Purchase"], CONSUMPTION: ["Tiêu thụ/cấp phát", "Consumption/issue"], STOCK_OPEN: ["Tồn đầu kỳ", "Opening stock"], STOCK_CLOSE: ["Tồn cuối kỳ", "Closing stock"],
};

export default function OperationsPage() {
  const { translate } = useI18n();
  return (
    <Shell eyebrow={translate("operations.operations")} needsPeriod title={translate("operations.trips-fuel")}
      sub={translate("operations.trips-are-split-into-legs")}>
      <Inner />
    </Shell>
  );
}

function Inner() {
  const { period, tick } = useApp();
  const { translate, tr, lang } = useI18n();
  const { data: o, error } = useApi<any>(period ? `/periods/${period}/operations` : null, [tick, period]);
  if (error) return <Notice tone="bad">{errorText(error)}</Notice>;
  if (!o) return <Loading />;
  return (
    <>
      <Card className="flex flex-col gap-3 !p-5">
        <h2 className="m-0 text-[17px] font-bold">{translate("operations.fuel-electricity-used-in-the")}</h2>
        <Table head={[translate("operations.vehicle"), translate("operations.tier"), translate("operations.method"), translate("operations.quantity"), "km", translate("operations.gps-km"), translate("operations.rate")]}>
          {o.activities.map((a: any) => <tr key={a.plate}><td className="whitespace-nowrap font-semibold">{a.plate}</td><td><TierBadge tier={a.tier} /></td><td className="min-w-[220px] text-[13px]">{srcText(a.source)}</td><td className="whitespace-nowrap">{vn(a.quantity)} {a.unit}</td><td>{vn(a.km, 0)}</td><td className="whitespace-nowrap">{a.gps_km ? vn(a.gps_km, 0) : "—"}</td><td className="whitespace-nowrap">{a.rate ? `${vn(a.rate)} ${a.unit}/100 km` : "—"}</td></tr>)}
        </Table>
        <p className="m-0 text-[12.5px] text-muted">{translate("operations.a-vehicle-missing-here-has")}</p>
      </Card>
      <Card className="flex flex-col gap-3 !p-5">
        <h2 className="m-0 text-[17px] font-bold">{translate("operations.trips-legs-and-waybills-trips", o.trips.length)}</h2>
        <div className="flex flex-col gap-2">
          {o.trips.map((t: any) => (
            <details key={t.trip_ref} className="group min-w-0 rounded-control border border-line bg-surface">
              <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 rounded-control px-4 py-2 text-sm transition-colors hover:bg-page">
                <b>{t.trip_ref}</b><span>{t.plate}</span><span className="text-muted">{t.legs.length} leg · {vn(t.legs.reduce((s: number, l: any) => s + Number(l.km), 0), 0)} km · {vn(t.tkm, 0)} tkm</span>
                {t.legs.some((l: any) => l.is_empty) && <Badge tone="neutral">{translate("operations.empty-leg")}</Badge>}
                {t.legs.some((l: any) => l.source === "MAP" || l.source === "MANUAL") && <Badge tone="warn">{translate("operations.estimated-distance")}</Badge>}
                {t.shipments.length === 0 && <Badge tone="bad">{translate("operations.missing-waybill")}</Badge>}
                <Ico name="chevron" className="ml-auto text-muted transition-transform group-open:rotate-180" />
              </summary>
              <div className="grid gap-3 border-t border-line p-3 xl:grid-cols-2">
                <Table head={["Leg", "km", translate("operations.km-source"), translate("operations.cargo-on-board"), "tkm"]}>
                  {t.legs.map((l: any) => <tr key={l.leg_no}><td>{l.leg_no}{l.is_empty ? translate("operations.empty") : ""}</td><td>{vn(l.km)}</td><td>{dataLabel(l.source, lang)}</td><td>{vn(l.mass_t, 3)} t</td><td>{vn(l.tkm, 0)}</td></tr>)}
                </Table>
                <Table head={[translate("operations.waybill"), translate("operations.customer"), translate("operations.tonnes"), translate("operations.original-value"), translate("operations.drop-leg"), "tkm"]}>
                  {t.shipments.map((s: any) => <tr key={s.waybill}><td>{s.waybill}{s.cargo_type ? <span className="block text-[12px] text-bad">{s.cargo_type}</span> : null}</td><td>{s.customer}</td><td>{vn(s.mass_t, 3)}</td><td>{s.original}</td><td>{s.drop_leg ?? translate("operations.last")}</td><td>{vn(s.tkm, 0)}</td></tr>)}
                </Table>
              </div>
            </details>
          ))}
        </div>
      </Card>
      {o.gps.length > 0 && (
        <Card className="flex flex-col gap-3 !p-5">
          <h2 className="m-0 text-[17px] font-bold">{translate("operations.gps-distance-reconciliation")}</h2>
          <Table head={[translate("operations.vehicle"), translate("operations.declared-km"), translate("operations.gps-km"), translate("operations.gap"), translate("operations.gps-points"), translate("operations.dropped-segments")]}>
            {o.gps.map((g: any) => {
              const gap = Number(g.declared_km) ? ((Number(g.gps_km) - Number(g.declared_km)) * 100) / Number(g.declared_km) : null;
              return (
                <tr key={g.plate}>
                  <td className="whitespace-nowrap font-semibold">{g.plate}</td><td>{vn(g.declared_km, 0)}</td><td>{vn(g.gps_km, 1)}</td>
                  <td className={gap !== null && Math.abs(gap) > 15 ? "whitespace-nowrap font-semibold text-bad" : "whitespace-nowrap"}>{gap === null ? "—" : `${gap > 0 ? "+" : ""}${vn(gap, 1)}%`}</td>
                  <td>{g.points}</td><td>{g.suspect || "—"}</td>
                </tr>
              );
            })}
          </Table>
          <p className="m-0 text-[12.5px] text-muted">{translate("operations.gps-is-used-only-for")}</p>
        </Card>
      )}
      {o.subcontracts.length > 0 && (
        <Card className="flex flex-col gap-3 !p-5">
          <h2 className="m-0 text-[17px] font-bold">{translate("operations.subcontracted-transport-trips", o.subcontracts.length)}</h2>
          <Table head={[translate("operations.carrier"), translate("operations.trip"), "km", translate("operations.tonnes"), "tkm", "gCO2e/tkm", translate("operations.data-source")]}>
            {o.subcontracts.map((x: any) => (
              <tr key={x.carrier_id + x.trip_ref}>
                <td>{x.carrier_name || x.carrier_id}<span className="block text-[12px] text-muted">{x.carrier_id}</span></td><td>{x.trip_ref}</td><td>{vn(x.km, 0)}</td><td>{vn(x.mass_t)}</td>
                <td>{vn(x.tkm, 0)}</td><td>{x.intensity ? vn(x.intensity, 1) : <span className="text-warn">{translate("operations.none")}</span>}</td><td>{dataLabel(x.data_source, lang)}</td>
              </tr>
            ))}
          </Table>
          <p className="m-0 text-[12.5px] text-muted">{translate("operations.reported-separately-never-added-to")}</p>
        </Card>
      )}
      <Card className="flex flex-col gap-3 !p-5">
        <h2 className="m-0 text-[17px] font-bold">{translate("operations.fuel-and-electricity-ledger")}</h2>
        <Table head={[translate("operations.date"), translate("operations.vehicle-depot"), translate("admin.energy"), translate("operations.kind"), translate("operations.quantity"), translate("operations.document")]}>
          {o.ledger.map((e: any, i: number) => <tr key={i}><td className="whitespace-nowrap">{e.date}</td><td>{e.plate ?? <span className="text-warn">{translate("operations.depot")} {e.depot} · {translate("operations.no-vehicle")}</span>}</td><td>{dataLabel(e.energy, lang)}</td><td>{KIND[e.kind] ? tr(...KIND[e.kind]) : e.kind}</td><td className="whitespace-nowrap">{vn(e.quantity)} {e.unit}</td><td>{e.reference}</td></tr>)}
        </Table>
      </Card>
    </>
  );
}
