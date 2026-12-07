"use client";
import { useRef, useState } from "react";
import { cx, inputCls } from "@/components/ui";
import { StateBadge, Table } from "@/components/bits";
import { Shell } from "@/components/Shell";
import { Button, Card, Loading, Notice } from "@/components/ui";
import { api, download, errorMessage } from "@/lib/api";
import { useApp } from "@/lib/app";
import { dt, short } from "@/lib/fmt";
import { useApi } from "@/lib/hooks";
import { message, useI18n, type LocalizedText } from "@/lib/i18n";
import { documentName, documentOrder, documents, fieldName, plainImportIssue, type DocumentKind } from "@/lib/plain";

type TemplateColumns = { required: string[]; optional: string[] };
type ImportJob = {
  id: number; template: string; filename: string; file_hash: string; status: string; created_at: string;
  counts?: { rows?: number; created?: number };
  errors: { row: number; code: string; field?: string; message: string }[];
  error_count: number; reused?: boolean;
};
const hasImportedRows = (job: ImportJob) =>
  (job.status === "COMPLETED" || job.status === "COMPLETED_WITH_WARNINGS") && (job.counts?.created ?? 0) > 0;

export default function ImportPage() {
  const { translate, tr } = useI18n();
  return (
    <Shell eyebrow={translate("import.step-1-import")} title={translate("import.data-import")}
      sub={tr("Xem tình trạng từng loại hồ sơ. Bắt đầu với danh sách xe, nhật ký chuyến đi và vận đơn, sau đó xem sổ nhiên liệu hoặc điện sạc theo loại xe.", "Check the status of each document type. Start with the fleet list, trip log and waybills, then review the fuel or charging records for your vehicles.")}>
      <Inner />
    </Shell>
  );
}

function Inner() {
  const { tick, refresh, me } = useApp();
  const { translate, tr, lang } = useI18n();
  const { data: meta } = useApi<{ templates: Record<DocumentKind, TemplateColumns> }>("/meta");
  const { data: mode } = useApi<{ hosted: boolean }>("/demo-mode");
  const { data: jobs } = useApi<ImportJob[]>("/imports", [tick]);
  const [revert, setRevert] = useState<{ id: number; reason: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "bad"; text: LocalizedText } | null>(null);
  if (!meta || !jobs || !mode) return <Loading />;
  const imports = documentOrder.map((name) => {
    const latest = jobs.find((job) => job.template === name);
    const received = jobs.find((job) => job.template === name && hasImportedRows(job));
    return { name, latest, received };
  });
  async function doRevert(e: React.FormEvent) {
    e.preventDefault();
    if (!revert) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ id: number; counts?: { reverted?: number } }>(`/imports/${revert.id}/revert`, { json: { reason: revert.reason } });
      setMsg({ tone: "ok", text: message("import.import-reverted-records-deleted-recalculate", r.id, r.counts?.reverted ?? 0) });
      setRevert(null);
      refresh();
    } catch (x) {
      setMsg({ tone: "bad", text: errorMessage(x) });
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {mode.hosted && <Notice>{tr("Bản demo trực tuyến chỉ dùng hồ sơ minh họa. Mở “Dữ liệu mẫu” trên thanh đầu trang để nạp hồ sơ và thử kiểm tra.", "The online demo uses sample records only. Open Sample data in the top bar to load records and try the checks.")}</Notice>}
      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-xl font-semibold">{tr("Tình trạng hồ sơ đã tải", "Uploaded document checklist")}</h2>
        <p className="m-0 text-sm text-muted">{tr("Danh sách này dựa trên lịch sử nhập tệp. Hồ sơ nhiên liệu, điện sạc, GPS và thuê ngoài chỉ cần khi phù hợp với hoạt động của bạn.", "This checklist uses your file import history. Fuel, charging, GPS and subcontracted records apply only where relevant to your operations.")}</p>
        <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2 xl:grid-cols-3">
          {imports.map(({ name, latest, received }) => (
            <li key={name} className="min-w-0">
              <a href={`#import-${name}`} className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-control border border-line bg-page px-3 py-2 text-sm no-underline hover:bg-brand-soft">
                <span className="font-semibold">{documentName(name, lang)}</span>
                <span className={latest?.error_count && latest.status !== "REVERTED" ? "text-warn" : "text-muted"}>
                  {latest?.error_count && latest.status !== "REVERTED"
                    ? tr("Tệp mới nhất cần sửa", "Latest file needs attention")
                    : received ? tr("Đã có dữ liệu nhập", "Rows imported") : tr("Chưa có dữ liệu nhập", "No rows imported")}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {imports.map(({ name, latest, received }, i) => <TemplateCard key={name} n={i + 1} name={name} columns={meta.templates[name]} latest={latest} received={received} onDone={refresh} sampleOnly={mode.hosted} />)}
      </div>
      <Card className="flex flex-col gap-3 !p-5">
        <h2 className="m-0 text-[18px] font-bold">{translate("import.import-history")}</h2>
        <p className="m-0 text-[13px] text-muted">{translate("import.imported-the-wrong-file-click")}</p>
        {msg && <Notice tone={msg.tone}>{tr(...msg.text)}</Notice>}
        {revert && (
          <form onSubmit={doRevert} className="flex flex-wrap items-center gap-2 rounded-[10px] bg-page p-3">
            <b className="text-[14px]">{translate("import.revert-import")} #{revert.id}</b>
            <input autoFocus value={revert.reason} onChange={(e) => setRevert({ ...revert, reason: e.target.value })} className={cx(inputCls, "min-w-[200px] flex-1")}
              placeholder={translate("import.reason-required-written-to-the")} aria-label={translate("import.revert-reason")} />
            <Button type="submit" variant="danger" busy={busy} disabled={revert.reason.trim().length < 5}>{translate("import.revert")}</Button>
            <Button variant="secondary" onClick={() => setRevert(null)}>{translate("admin.cancel")}</Button>
          </form>
        )}
        {jobs.length === 0 ? <p className="m-0 text-[14px] text-muted">{translate("import.no-files-yet")}</p> : (
          <Table head={["#", tr("Loại hồ sơ", "Document type"), translate("import.file"), translate("admin.status"), translate("import.rows"), translate("import.written"), tr("Cần sửa", "Needs attention"), translate("import.time"), ""]}>
            {jobs.map((j) => (
              <tr key={j.id}>
                <td>{j.id}</td><td>{documentName(j.template, lang)}</td><td className="max-w-[200px] break-all">{j.filename}</td><td><StateBadge s={j.status} /></td>
                <td>{j.counts?.rows ?? "—"}</td><td>{j.counts?.created ?? 0}</td><td className={j.error_count ? "font-semibold text-bad" : ""}>{j.error_count}</td>
                <td className="whitespace-nowrap">{dt(j.created_at)}</td>
                <td className="whitespace-nowrap">
                  <span className="flex gap-3">
                    {j.error_count > 0 && <button className="text-[13px] font-semibold text-brand-ink underline" onClick={() => download(`/imports/${j.id}/errors.csv`, "loi.csv")}>{translate("import.error-report")}</button>}
                    {me?.role !== "VIEWER" && (j.status === "COMPLETED" || j.status === "COMPLETED_WITH_WARNINGS") && (
                      <button className="inline-flex items-center gap-1 text-[13px] font-semibold text-bad underline" onClick={() => setRevert({ id: j.id, reason: "" })}>{translate("import.revert")}</button>
                    )}
                  </span>
                  <details className="mt-2 text-xs text-muted">
                    <summary className="cursor-pointer">{tr("Đối chiếu tệp gốc", "Verify source file")}</summary>
                    <span className="font-mono" title={j.file_hash}>SHA-256 {short(j.file_hash)}</span>
                  </details>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}

function TemplateCard({ n, name, columns, latest, received, onDone, sampleOnly }: {
  n: number; name: DocumentKind; columns: TemplateColumns; latest?: ImportJob; received?: ImportJob; onDone: () => void; sampleOnly: boolean;
}) {
  const { translate, tr, lang } = useI18n();
  const guide = documents[name];
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<ImportJob | null>(null);
  const [err, setErr] = useState<LocalizedText | null>(null);
  const [retry, setRetry] = useState<{ file: File; id: string } | null>(null);
  async function upload(file?: File, previousId?: string) {
    if (!file || sampleOnly) return;
    const id = previousId ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
    setBusy(true);
    setErr(null);
    setRes(null);
    setRetry(null);
    const form = new FormData();
    form.append("template", name);
    form.append("file", file, file.name);
    form.append("import_id", id);
    try {
      setRes(await api("/imports", { form }));
      onDone();
    } catch (e) {
      setErr(errorMessage(e));
      if (e instanceof TypeError) setRetry({ file, id });
    } finally {
      setBusy(false);
    }
  }
  const shown = res && latest?.id === res.id && latest.status === "REVERTED"
    ? null : res ?? (latest?.error_count && latest.status !== "REVERTED" ? latest : null);
  return (
    <Card id={`import-${name}`} className="motion-reveal flex scroll-mt-24 flex-col gap-3 !p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <span className="text-[13px] font-semibold text-muted">{n <= 3 ? translate("import.step", n) : tr("Khi có phát sinh", "When applicable")}</span>
          <h2 className="m-0 text-base font-bold">{tr(guide.name[0], guide.name[1])}</h2>
        </div>
        {latest && <StateBadge s={latest.status} />}
      </div>
      <p className="m-0 text-sm leading-relaxed text-muted">{tr(guide.notes[0], guide.notes[1])}</p>
      {received && <p className="m-0 break-all text-sm text-muted">{tr("Đã nhận tệp", "File received")}: {received.filename}</p>}
      <div className="flex flex-1 flex-col gap-2 text-sm">
        <Cols label={tr("Thông tin cần có", "What to include")} cols={columns.required} />
        {columns.optional.length > 0 && <Cols label={tr("Bổ sung nếu có", "Include if available")} cols={columns.optional} />}
      </div>
      <div className="flex flex-wrap gap-2">
        {!sampleOnly && <>
          <Button busy={busy} onClick={() => input.current?.click()}>{tr("Tải hồ sơ lên", "Upload records")}</Button>
          {retry && <Button variant="secondary" disabled={busy} onClick={() => upload(retry.file, retry.id)}>{translate("import.retry-import")}</Button>}
          <input ref={input} type="file" hidden accept=".csv,.xlsx" onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ""))} />
        </>}
        <Button variant="ghost" onClick={() => download(`/templates/${name}.csv`, `${name}.csv`)}>{tr("Tải tệp mẫu", "Download template")}</Button>
      </div>
      <details className="rounded-control border border-line px-3">
        <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-semibold">{tr("Cách điền tệp mẫu", "How to fill in the template")}</summary>
        <div className="space-y-2 pb-3 text-sm">
          <p className="m-0 text-muted">{tr("Giữ nguyên tên cột trong tệp mẫu", "Keep the exact template column headers")}: <code>{name}.csv</code></p>
          <dl className="m-0 grid gap-1">
            {[...columns.required, ...columns.optional].map((col) => (
              <div key={col} className="flex flex-wrap items-baseline gap-x-2">
                <dt className="font-medium">{fieldName(col, lang)}</dt>
                <dd className="m-0 break-all text-muted"><code>{col}</code></dd>
              </div>
            ))}
          </dl>
          <p className="m-0 text-muted">{tr(guide.format[0], guide.format[1])}</p>
        </div>
      </details>
      {err && <Notice tone="bad">{tr(...err)}</Notice>}
      {shown && (
        <Notice tone={shown.status === "COMPLETED" ? "ok" : shown.status === "FAILED" ? "bad" : "warn"}
          title={shown.reused ? translate("import.this-file-was-already-imported") : translate("import.rows-written-rows-with-errors", shown.counts?.created ?? 0, shown.error_count)}>
          {shown.errors.slice(0, 6).map((e, i) => <div key={i}>{e.row > 0 ? `${translate("import.row")} ${e.row}` : tr("Tệp", "File")}: {plainImportIssue(e, lang)}</div>)}
          {shown.error_count > 6 && <div>{translate("import.and-more-download-the-error", shown.error_count - 6)}</div>}
        </Notice>
      )}
    </Card>
  );
}

function Cols({ label, cols }: { label: string; cols: string[] }) {
  const { lang } = useI18n();
  return (
    <div className="flex flex-wrap items-baseline gap-1">
      <b className="mr-1">{label}:</b>
      <span className="min-w-0 text-muted">{cols.map((col) => fieldName(col, lang)).join(" · ")}</span>
    </div>
  );
}
