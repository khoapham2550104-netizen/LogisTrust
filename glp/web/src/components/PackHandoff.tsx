"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Card, Field, inputCls, Notice } from "@/components/ui";
import { api, errorText, errorMessage } from "@/lib/api";
import { useApp } from "@/lib/app";
import { monthLabel } from "@/lib/fmt";
import { EVIDENCE, EVIDENCE_FILES, type EvidenceCategory, type Grant, type Pack, localDate } from "@/lib/handoff";
import { useApi } from "@/lib/hooks";
import { useI18n, type LocalizedText } from "@/lib/i18n";

const PATH = "/preview-handoff/packs";

type FrozenPack = { id: number; report_id: number; period: string; version: number; zip_sha256: string; files: { name: string; sha256: string; bytes: number }[] };

export function PackHandoff({ packs }: { packs: FrozenPack[] }) {
  const { translate, tr } = useI18n();
  const { me } = useApp();
  const { data: status } = useApi<{ enabled: boolean }>("/preview-handoff/status");
  const [choice, setChoice] = useState<number | null>(null);
  if (!status?.enabled || me?.role !== "OWNER") return null;
  const eligible = packs.filter((pack) => pack.files.some((file) => file.name === "baseline.json"));
  const selected = eligible.find((pack) => pack.id === choice) ?? eligible[0];
  const files = selected?.files.filter((file) => file.name in EVIDENCE_FILES)
    .map((file) => ({ key: file.name, label: tr(...EVIDENCE[EVIDENCE_FILES[file.name]]), sha256: file.sha256, bytes: file.bytes })) ?? [];
  return <Card id="handoff" className="grid gap-4 !p-5">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="m-0 text-lg font-bold">{translate("packhandoff.reviewer-handoff")}</h2>
        <p className="mt-1 text-sm text-muted">{translate("packhandoff.choose-a-version-and-files")}</p>
      </div>
      <Badge tone="warn">{translate("packhandoff.internal-demo-sample-data")}</Badge>
    </div>
    <Notice>{translate("packhandoff.use-simulated-recipients-only-demo")}</Notice>
    {!selected && <Notice>{translate("packhandoff.load-sample-data-submit-a")}</Notice>}
    {selected && <>
      <Field label={translate("packhandoff.version-to-share")}><select className={inputCls} value={selected.id} onChange={(event) => setChoice(Number(event.target.value))}>
        {eligible.map((pack) => <option key={pack.id} value={pack.id}>{monthLabel(pack.period)} · {translate("packhandoff.pack-v", pack.version)}</option>)}
      </select></Field>
      <GrantPanel key={selected.id} pack={{ id: selected.id, report_id: selected.report_id, sha256: selected.zip_sha256,
        manifest: { period: selected.period, report_version: selected.version, files, notice: "",
          missing: files.some((file) => file.key === "scenario.json") ? [] : [tr(...EVIDENCE.scenario)] } }} />
    </>}
  </Card>;
}

function GrantPanel({ pack }: { pack: Pack }) {
  const { translate, tr } = useI18n();
  const { manifest } = pack;
  const grants = useApi<Grant[]>(`${PATH}/${pack.id}/grants`);
  const requests = useApi<{ id: number; category: EvidenceCategory; recipient: string; created_at: string }[]>(`${PATH}/${pack.id}/requests`);
  const [selected, setSelected] = useState(() => ["baseline.json"]);
  const [recipient, setRecipient] = useState("");
  const [purpose, setPurpose] = useState("");
  const [duration, setDuration] = useState(60);
  const [invite, setInvite] = useState<{ id: number; url: string } | null>(null);
  const [message, setMessage] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState<LocalizedText | null>(null);
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 10000);
    return () => window.clearInterval(timer);
  }, []);

  async function perform(action: string, task: () => Promise<void>) {
    setBusy(action);
    setError(null);
    setMessage(false);
    try { await task(); } catch (exception) { setError(errorMessage(exception)); } finally { setBusy(""); }
  }

  function issue(event: React.FormEvent) {
    event.preventDefault();
    void perform("issue", async () => {
      const grant = await api<Grant & { token: string }>(`${PATH}/${pack.id}/grants`, {
        json: { recipient, purpose, valid_minutes: duration, file_keys: selected },
      });
      setInvite({ id: grant.id, url: `${location.origin}/review#${grant.token}` });
      await grants.reload();
    });
  }

  return <section className="flex min-w-0 flex-col gap-4 rounded-panel border border-line bg-page p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="m-0 text-base font-bold">{monthLabel(manifest.period)} · {translate("packhandoff.pack-v", manifest.report_version)}</h3>
        <p className="my-1 break-all font-mono text-xs text-muted">SHA-256 {pack.sha256}</p>
      </div>
    </div>
    <div className="grid gap-2 rounded-control bg-surface p-4 text-sm">
      <b>{translate("packhandoff.sample-evidence-items", manifest.files.length, Object.keys(EVIDENCE_FILES).length)}</b>
      <ul className="m-0 grid list-none gap-1 p-0 sm:grid-cols-2">
        {Object.entries(EVIDENCE_FILES).map(([key, category]) => <li key={key}>{manifest.files.some((file) => file.key === key) ? translate("packhandoff.included") : translate("packhandoff.missing")} · {tr(...EVIDENCE[category])}</li>)}
      </ul>
    </div>
    {manifest.missing.length > 0 && <Notice tone="warn">{translate("packhandoff.missing-from-the-pack-run", manifest.missing.join(", "))}</Notice>}
    {error && <Notice tone="bad">{tr(...error)}</Notice>}
    {message && <p role="status" className="m-0 text-sm">{translate("packhandoff.link-copied")}</p>}
    <form onSubmit={issue} className="grid gap-3 sm:grid-cols-2">
      <Field label={translate("packhandoff.simulated-reviewer-name")}><input className={inputCls} value={recipient} onChange={(e) => setRecipient(e.target.value)} required minLength={2} maxLength={100} /></Field>
      <Field label={translate("packhandoff.purpose-of-sharing")}><input className={inputCls} value={purpose} onChange={(e) => setPurpose(e.target.value)} required minLength={5} maxLength={200} placeholder={translate("packhandoff.for-example-review-vehicle-replacement")} /></Field>
      <fieldset className="m-0 rounded-lg border border-line px-3 pb-3 sm:col-span-2">
        <legend className="px-1 text-sm font-semibold">{translate("packhandoff.files-available-to-the-reviewer")}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {manifest.files.map((file) => <label key={file.key} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-2 text-sm hover:bg-surface">
            <input type="checkbox" checked={selected.includes(file.key)} onChange={(e) => {
              const checked = e.target.checked;
              setSelected((current) => checked ? [...current, file.key] : current.filter((key) => key !== file.key));
            }} />{file.label}
          </label>)}
        </div>
      </fieldset>
      <Field label={translate("packhandoff.access-duration")}><select className={inputCls} value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
        <option value={1}>{translate("packhandoff.1-minute-test-expiry")}</option><option value={15}>{translate("packhandoff.15-minutes")}</option><option value={60}>{translate("packhandoff.1-hour")}</option><option value={1440}>{translate("packhandoff.24-hours")}</option>
      </select></Field>
      <Button type="submit" className="self-end" disabled={!selected.length || !!busy} busy={busy === "issue"}>{translate("packhandoff.create-reviewer-link")}</Button>
    </form>
    {invite && <div className="grid gap-2 rounded-control border border-line bg-surface p-4">
      <label className="text-sm font-semibold" htmlFor={`invite-${pack.id}`}>{translate("packhandoff.reviewer-link-copy-now")}</label>
      <input id={`invite-${pack.id}`} className={inputCls} value={invite.url} readOnly onFocus={(e) => e.target.select()} />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => perform("copy", async () => {
          await navigator.clipboard.writeText(invite.url);
          setMessage(true);
        })}>{translate("packhandoff.copy-link")}</Button>
        <a href={invite.url} target="_blank" rel="noreferrer">{translate("packhandoff.open-as-reviewer")}</a>
      </div>
    </div>}
    <div className="grid gap-2">
      <h4 className="m-0 text-sm font-bold">{translate("packhandoff.granted-access")}</h4>
      {grants.error && <Notice tone="bad">{errorText(grants.error)}</Notice>}
      {grants.data?.length === 0 && <p className="m-0 text-sm text-muted">{translate("packhandoff.no-reviewer-access-granted-yet")}</p>}
      {grants.data?.map((grant) => {
        const remaining = Date.parse(grant.expires_at) - clock;
        const status = grant.status === "ACTIVE" && remaining <= 0 ? "EXPIRED" : grant.status;
        return <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-control bg-surface p-4" key={grant.id}>
        <div className="min-w-0 break-words text-sm">
          <b>{grant.recipient}</b> · {grant.purpose}
          <p className="m-0 text-muted">{translate("packhandoff.file-s-expires", grant.file_keys.length, localDate(grant.expires_at))}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={status === "ACTIVE" ? remaining <= 300000 ? "warn" : "ok" : "neutral"}>{status === "ACTIVE" ? remaining <= 300000 ? translate("packhandoff.expires-soon") : translate("packhandoff.active") : status === "REVOKED" ? translate("packhandoff.revoked") : translate("packhandoff.expired")}</Badge>
          {status === "ACTIVE" && <Button variant="danger" busy={busy === `r${grant.id}`} onClick={() => perform(`r${grant.id}`, async () => {
            await api(`/preview-handoff/grants/${grant.id}/revoke`, { json: {} });
            if (invite?.id === grant.id) setInvite(null);
            await grants.reload();
          })}>{translate("packhandoff.revoke")}</Button>}
        </div>
      </div>;
      })}
    </div>
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="m-0 text-sm font-bold">{translate("packhandoff.evidence-requests")}</h4>
        <Button variant="ghost" onClick={() => requests.reload()}>{translate("packhandoff.refresh")}</Button>
      </div>
      {requests.error && <Notice tone="bad">{errorText(requests.error)}</Notice>}
      {requests.data?.length === 0 && <p className="m-0 text-sm text-muted">{translate("packhandoff.no-requests-yet")}</p>}
      {requests.data?.map((request) => <p key={request.id} className="m-0 wrap-anywhere rounded-control bg-surface p-4 text-sm">
        <b>{tr(...EVIDENCE[request.category])}</b> · {request.recipient} · {localDate(request.created_at)}
      </p>)}
    </div>
  </section>;
}
