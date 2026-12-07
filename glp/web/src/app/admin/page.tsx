"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { StateBadge, Table } from "@/components/bits";
import { Shell } from "@/components/Shell";
import { Button, Card, cx, Field, inputCls, Loading, Notice } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { dataLabel } from "@/lib/display";
import { useApp } from "@/lib/app";
import { useApi } from "@/lib/hooks";
import { message, useI18n, type LocalizedText } from "@/lib/i18n";

const UNIT: Record<string, string> = { DIESEL: "kgCO2e/L", GASOLINE: "kgCO2e/L", ELECTRICITY: "kgCO2e/kWh" };
const EMPTY = { code: "", energy: "DIESEL", value: "", unit: UNIT.DIESEL, boundary: "WTW", gas_coverage: "CO2e (GWP AR5)", geography: "VN", valid_from: "", valid_to: "", source: "", license: "" };

export default function AdminPage() {
  const { translate } = useI18n();
  return (
    <Shell eyebrow={translate("admin.administration")} title={translate("admin.factor-admin")}
      sub={translate("admin.factor-registry-with-maker-checker")}>
      <Inner />
    </Shell>
  );
}

function Inner() {
  const { me, tick, refresh } = useApp();
  const { translate, tr, lang } = useI18n();
  const { data: factors } = useApi<any[]>("/factors", [tick]);
  const [f, setF] = useState<Record<string, string>>(EMPTY);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "bad" | "warn"; text: LocalizedText } | null>(null);
  const [retire, setRetire] = useState<{ id: number; reason: string } | null>(null);
  const isAdmin = me?.role === "ADMIN";
  if (!factors) return <Loading />;

  async function act(key: string, fn: () => Promise<any>, ok: (r: any) => LocalizedText) {
    setBusy(key);
    setMsg(null);
    try {
      const r = await fn();
      setMsg({ tone: r?.issues?.length ? "warn" : "ok", text: ok(r) });
      refresh();
      return r;
    } catch (e) {
      setMsg({ tone: "bad", text: errorMessage(e) });
    } finally {
      setBusy("");
    }
  }
  const create = (e: React.FormEvent) => {
    e.preventDefault();
    act("create", () => api("/factors", { json: { ...f, valid_to: f.valid_to || null } }), (r) => {
      setF(EMPTY);
      return r.issues?.length ? message("admin.created-v-draft-but-it", r.code, r.version, r.issues.join(" "))
        : message("admin.created-v-as-draft-sign", r.code, r.version);
    });
  };
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((cur) => ({ ...cur, [k]: e.target.value, ...(k === "energy" ? { unit: UNIT[e.target.value] } : {}) }));

  return (
    <>
      {!isAdmin && (
        <Notice tone="warn" title={translate("admin.factor-admin-role-required")}>
          {translate("admin.open-the-user-menu-at")}
        </Notice>
      )}
      <Card className="flex flex-col gap-2 !p-5">
        <h2 className="m-0 text-[17px] font-bold">{translate("admin.maker-checker-process")}</h2>
        <ol className="m-0 grid gap-2 pl-5 text-[14px] md:grid-cols-3">
          <li><b>{translate("admin.create-maker")}</b> {translate("admin.an-admin-enters-value-unit")}</li>
          <li><b>{translate("admin.approve-checker")}</b> {translate("admin.a-different-admin-approves-the")}</li>
          <li><b>{translate("admin.use")}</b> {translate("admin.periods-within-validity-use-the")}</li>
        </ol>
        {me && <p className="m-0 text-[13px] text-muted">{translate("admin.you-are")} <span className="font-mono">{me.actor}</span>.</p>}
      </Card>
      {msg && <Notice tone={msg.tone}>{tr(...msg.text)}</Notice>}

      <Card className="flex flex-col gap-3 !p-5">
        <h2 className="m-0 text-[17px] font-bold">{translate("methods.factor-registry")} ({factors.length})</h2>
        <Table head={[translate("admin.code"), translate("admin.value"), translate("admin.boundary"), translate("admin.validity"), translate("admin.status"), translate("admin.created-approved-by"), ""]}>
          {factors.map((x) => (
            <tr key={x.id}>
              <td className="font-semibold">{x.code} v{x.version}<span className="block text-[12px] font-normal text-muted">{dataLabel(x.energy, lang)}</span>{x.is_test && <span className="block text-[12px] font-bold text-bad">TEST</span>}</td>
              <td className="whitespace-nowrap">{x.value} {x.unit}</td>
              <td>{dataLabel(x.boundary, lang)}</td>
              <td className="whitespace-nowrap">{x.valid_from} → {x.valid_to ?? translate("admin.now")}</td>
              <td><StateBadge s={x.status} /></td>
              <td className="text-[13px]"><span className="block">{x.created_by || "—"}</span><span className="block text-muted">{x.approved_by || translate("admin.not-approved")}</span></td>
              <td className="whitespace-nowrap">
                <span className="flex flex-col items-start gap-1">
                {isAdmin && x.status === "DRAFT" && (
                  <Button className="!min-h-9 !px-3 !text-[13px]" busy={busy === `a${x.id}`} disabled={x.created_by === me?.actor}
                    title={x.created_by === me?.actor ? translate("admin.the-creator-cannot-approve") : undefined}
                    onClick={() => act(`a${x.id}`, () => api(`/factors/${x.id}/approve`, { method: "POST" }), (r) => message("admin.approved-v", r.code, r.version))}>{translate("admin.approve")}</Button>
                )}
                {isAdmin && x.status !== "RETIRED" && !x.is_test && (
                  <Button variant="ghost" className="!min-h-9 !px-3 !text-[13px]" onClick={() => setRetire({ id: x.id, reason: "" })}>{translate("admin.retire")}</Button>
                )}
                </span>
              </td>
            </tr>
          ))}
        </Table>
        {retire && (
          <form className="flex flex-wrap items-center gap-2 rounded-[10px] bg-page p-3"
            onSubmit={(e) => (e.preventDefault(), act("retire", () => api(`/factors/${retire.id}/retire`, { json: { reason: retire.reason } }), (r) => (setRetire(null), message("admin.retired-v", r.code, r.version))))}>
            <input autoFocus value={retire.reason} onChange={(e) => setRetire({ ...retire, reason: e.target.value })} className={cx(inputCls, "min-w-[200px] flex-1")} placeholder={translate("admin.reason-for-retiring-required")} aria-label={translate("admin.retire-reason")} />
            <Button type="submit" variant="danger" busy={busy === "retire"} disabled={retire.reason.trim().length < 5}>{translate("admin.retire")}</Button>
            <Button variant="secondary" onClick={() => setRetire(null)}>{translate("admin.cancel")}</Button>
          </form>
        )}
        <p className="m-0 text-[12.5px] text-muted">{translate("admin.retiring-affects-only-new-calculations")}</p>
      </Card>

      {isAdmin && (
        <Card className="flex flex-col gap-4 !p-5">
          <h2 className="m-0 text-[17px] font-bold">{translate("admin.create-new-factor-draft")}</h2>
          <form onSubmit={create} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label={translate("admin.code-capitals-digits")}><input required value={f.code} onChange={set("code")} className={inputCls} placeholder="VN-DO-WTW-2026" /></Field>
            <Field label={translate("admin.energy")}>
              <select value={f.energy} onChange={set("energy")} className={inputCls}><option value="DIESEL">Diesel</option><option value="GASOLINE">{translate("admin.gasoline")}</option><option value="ELECTRICITY">{translate("admin.electricity")}</option></select>
            </Field>
            <Field label={`${translate("admin.value")} (${f.unit})`}><input required inputMode="decimal" value={f.value} onChange={set("value")} className={inputCls} placeholder="3,17" /></Field>
            <Field label={translate("admin.unit")}><input required value={f.unit} onChange={set("unit")} className={inputCls} /></Field>
            <Field label={translate("admin.boundary")}>
              <select value={f.boundary} onChange={set("boundary")} className={inputCls}><option>WTW</option><option>TTW</option><option>WTT</option></select>
            </Field>
            <Field label={translate("admin.gas-coverage")}><input value={f.gas_coverage} onChange={set("gas_coverage")} className={inputCls} /></Field>
            <Field label={translate("admin.valid-from")}><input required type="date" value={f.valid_from} onChange={set("valid_from")} className={inputCls} /></Field>
            <Field label={translate("admin.valid-to-blank-open-ended")}><input type="date" value={f.valid_to} onChange={set("valid_to")} className={inputCls} /></Field>
            <Field label={translate("admin.geography")}><input value={f.geography} onChange={set("geography")} className={inputCls} /></Field>
            <div className="sm:col-span-2 lg:col-span-3">
              <Field label={translate("admin.source-document-table-page-at")}><textarea required rows={2} value={f.source} onChange={set("source")} className={cx(inputCls, "py-2")} /></Field>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Field label={translate("admin.license-terms-of-use")}><input value={f.license} onChange={set("license")} className={inputCls} /></Field>
            </div>
            <div className="sm:col-span-2 lg:col-span-3"><Button type="submit" busy={busy === "create"}>{translate("admin.create-draft-factor")}</Button></div>
          </form>
        </Card>
      )}
    </>
  );
}
