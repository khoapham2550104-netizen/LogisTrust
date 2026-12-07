"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { PrefsControls, Shell } from "@/components/Shell";
import { Button, Card, Field, inputCls, Notice } from "@/components/ui";
import { api, download, errorMessage } from "@/lib/api";
import { useApp } from "@/lib/app";
import { message, useI18n, type LocalizedText } from "@/lib/i18n";

export default function SettingsPage() {
  const { translate } = useI18n();
  return (
    <Shell eyebrow={translate("settings.workspace")} title={translate("settings.settings")}
      sub={translate("settings.appearance-language-organization-details-sample")}>
      <Inner />
    </Shell>
  );
}

function Inner() {
  const { org, setOrg, refresh, setPeriod } = useApp();
  const { translate, tr } = useI18n();
  const [f, setF] = useState({ legal_name: org.legal_name, tax_id: org.tax_id, transport_type: org.transport_type });
  const [msg, setMsg] = useState<{ ok: boolean; text: LocalizedText } | null>(null);
  const [busy, setBusy] = useState("");
  const bad = !!f.tax_id && !/^\d{10}(-\d{3})?$/.test(f.tax_id);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      setOrg(await api("/org", { method: "PUT", json: f }));
      setMsg({ ok: true, text: message("settings.saved") });
    } catch (x) {
      setMsg({ ok: false, text: errorMessage(x) });
    }
  }
  async function sample(full: boolean) {
    setBusy(full ? "full" : "load");
    try {
      const r: any = await api("/samples/load", { json: { full } });
      setPeriod(r.period);
      refresh();
      setMsg({ ok: true, text: full ? message("settings.loaded-and-calculated-6-sample") : message("settings.sample-data-loaded-open-data") });
    } catch (x) {
      setMsg({ ok: false, text: errorMessage(x) });
    } finally {
      setBusy("");
    }
  }
  async function reset() {
    if (!window.confirm(translate("settings.start-a-new-empty-workspace"))) return;
    await api("/session/reset", { method: "POST" });
    window.location.href = "/";
  }
  return (
    <>
      {msg && <Notice tone={msg.ok ? "ok" : "bad"}>{tr(...msg.text)}</Notice>}
      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <b className="text-[17px]">{translate("settings.appearance-and-language")}</b>
          <p className="m-0 text-[14px] text-muted">{translate("settings.saved-in-this-browser-system")}</p>
        </div>
        <div className="max-w-[460px]"><PrefsControls /></div>
      </Card>
      <Card>
        <form onSubmit={save} className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1.4fr_auto]">
          <Field label={translate("settings.legal-name-of-the-organization")}><input value={f.legal_name} onChange={(e) => setF({ ...f, legal_name: e.target.value })} maxLength={255} className={inputCls} placeholder={translate("settings.abc-transport-co-ltd")} /></Field>
          <Field label={translate("settings.tax-id")} error={bad ? translate("settings.10-digits-or-10-digits") : undefined}><input value={f.tax_id} onChange={(e) => setF({ ...f, tax_id: e.target.value })} inputMode="numeric" className={inputCls} /></Field>
          <Field label={translate("settings.transport-type")}><input value={f.transport_type} onChange={(e) => setF({ ...f, transport_type: e.target.value })} maxLength={60} className={inputCls} /></Field>
          <Button type="submit" disabled={bad}>{translate("settings.save")}</Button>
        </form>
      </Card>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <b className="text-[17px]">{translate("settings.sample-data")}</b>
          <p className="m-0 text-[14px] text-muted">{translate("settings.a-fictional-6-month-fleet")}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button busy={busy === "full"} disabled={!!busy} onClick={() => sample(true)}>{translate("overview.load-sample-and-score")}</Button>
          <Button variant="secondary" busy={busy === "load"} disabled={!!busy} onClick={() => sample(false)}>{translate("settings.load-sample-data-only")}</Button>
          <Button variant="ghost" onClick={() => download("/samples.zip", "logistrust-du-lieu-mau.zip")}>{translate("settings.download-sample-csvs-zip")}</Button>
        </div>
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <b className="text-[17px]">{translate("settings.new-workspace")}</b>
          <span className="text-[14px] text-muted">{translate("settings.start-over-with-an-empty")}</span>
        </div>
        <Button variant="danger" onClick={reset}>{translate("settings.create-new-workspace")}</Button>
      </Card>
    </>
  );
}
