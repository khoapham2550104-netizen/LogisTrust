"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Card, Field, inputCls, LangSwitch, Notice } from "@/components/ui";
import { api, download, errorText } from "@/lib/api";
import { monthLabel, vn } from "@/lib/fmt";
import { EVIDENCE, EVIDENCE_FILES, type EvidenceCategory, type Grant, type PackFile, localDate } from "@/lib/handoff";
import { useI18n } from "@/lib/i18n";

type Review = { grant: Grant; period: string; report_version: number; files: PackFile[] };
type Baseline = { kgco2e: string; tkm: string; intensity: string | null; boundary: string; method_version: string; result_sha256: string };

export default function ReviewerPage() {
  const { translate, tr } = useI18n();
  const [token, setToken] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [baseline, setBaseline] = useState<Baseline | null>(null);
  const [error, setError] = useState<{ cause: unknown } | "expired" | null>(null);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState(false);
  const [category, setCategory] = useState<EvidenceCategory>("quote");

  useEffect(() => {
    function readInvite() { setToken(location.hash.slice(1)); }
    readInvite();
    window.addEventListener("hashchange", readInvite);
    return () => window.removeEventListener("hashchange", readInvite);
  }, []);

  useEffect(() => {
    setReview(null);
    setBaseline(null);
    setError(null);
    if (!token) return;
    let active = true;
    setBusy("open");
    api<Review>("/preview-review", { invite: token })
      .then((record) => { if (active) setReview(record); })
      .catch((exception) => { if (active) setError({ cause: exception }); })
      .finally(() => { if (active) setBusy(""); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (!review) return;
    const remaining = Math.max(0, Date.parse(review.grant.expires_at) - Date.now());
    const expiry = window.setTimeout(() => {
      setReview(null);
      setBaseline(null);
      setError("expired");
    }, remaining);
    return () => window.clearTimeout(expiry);
  }, [review]);

  async function act(action: string, task: () => Promise<void>) {
    setBusy(action);
    setError(null);
    setMessage(false);
    try { await task(); } catch (exception) {
      setBaseline(null);
      setError({ cause: exception });
    } finally { setBusy(""); }
  }

  return <main className="mx-auto grid min-h-dvh max-w-3xl content-start gap-6 px-4 py-6 sm:px-6 sm:py-12">
    <header className="scene-intro">
      <div className="mb-3 flex flex-wrap items-center gap-3"><b className="text-brand-ink">LogisTrust</b><Badge tone="warn">{translate("review.simulated-reviewer")}</Badge><LangSwitch className="ml-auto" /></div>
      <h1 className="scene-title m-0 font-semibold">{translate("review.fleet-financing-dossier")}</h1>
      <p className="mt-2 text-muted">{translate("review.review-the-evidence-shared-by")}</p>
    </header>
    <Notice tone="warn">{translate("review.sample-data-file-access-is")}</Notice>
    {busy === "open" && <p role="status">{translate("review.checking-access")}</p>}
    {!token && <Notice>{translate("review.open-the-link-the-dossier")}</Notice>}
    {error && <Notice tone="bad">{error === "expired" ? translate("review.access-has-expired-contact-the") : errorText(error.cause)}</Notice>}
    {message && <p role="status" className="m-0 text-brand-ink">{translate("review.your-evidence-request-was-sent")}</p>}
    {review && <Card className="grid gap-4">
      <div>
        <h2 className="m-0 text-xl font-bold">{monthLabel(review.period)} · {translate("review.report-v", review.report_version)}</h2>
        <p className="mt-1 break-words text-sm text-muted">{review.grant.recipient} · {review.grant.purpose} · {translate("review.expires")} {localDate(review.grant.expires_at)}</p>
      </div>
      <div className="grid gap-2">
        {review.files.map((file) => <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-page p-3" key={file.key}>
          <div className="min-w-0"><b>{EVIDENCE_FILES[file.key] ? tr(...EVIDENCE[EVIDENCE_FILES[file.key]]) : file.label}</b><p className="my-1 break-all font-mono text-xs text-muted">SHA-256 {file.sha256}</p></div>
          <div className="flex flex-wrap gap-2">
            {file.key === "baseline.json" && <Button variant="ghost" busy={busy === "baseline"} onClick={() => act("baseline", async () => {
              setBaseline(await api<Baseline>("/preview-review/files/baseline.json", { invite: token }));
            })}>{translate("review.view-baseline")}</Button>}
            <Button variant="secondary" busy={busy === file.key} onClick={() => act(file.key, async () => {
              await download(`/preview-review/files/${file.key}`, file.key, { invite: token });
            })}>{translate("review.download-file")}</Button>
          </div>
        </div>)}
      </div>
      {baseline && <div className="grid gap-2 rounded-xl border border-line p-4">
        <h3 className="m-0 font-bold">{translate("review.frozen-baseline")}</h3>
        <p className="m-0">{vn(baseline.kgco2e, 2)} kgCO₂e · {vn(baseline.tkm, 0)} tkm · {baseline.intensity ? `${vn(baseline.intensity, 1)} gCO₂e/tkm` : translate("review.emission-intensity-unavailable")}</p>
        <p className="m-0 break-all text-sm text-muted">{baseline.boundary} · {baseline.method_version} · {translate("reports.result-sha-256")} {baseline.result_sha256}</p>
      </div>}
      <form className="grid gap-2 sm:grid-cols-[1fr_auto]" onSubmit={(event) => {
        event.preventDefault();
        void act("request", async () => {
          await api("/preview-review/requests", { invite: token, json: { category } });
          setMessage(true);
        });
      }}>
        <Field label={translate("review.evidence-needed")}><select className={inputCls} value={category} onChange={(event) => setCategory(event.target.value as EvidenceCategory)}>
          {Object.entries(EVIDENCE).map(([key, label]) => <option key={key} value={key}>{tr(...label)}</option>)}
        </select></Field>
        <Button type="submit" className="self-end" busy={busy === "request"}>{translate("review.send-request")}</Button>
      </form>
    </Card>}
  </main>;
}
