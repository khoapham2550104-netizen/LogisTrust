"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Card, Field, inputCls, Notice } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useApp } from "@/lib/app";
import { monthLabel } from "@/lib/fmt";
import { EVIDENCE, type EvidenceCategory, type Grant, type Pack, localDate } from "@/lib/handoff";
import { useApi } from "@/lib/hooks";

const PATH = "/preview-handoff/packs";
const LABELS: Record<string, string> = {
  "baseline.json": EVIDENCE.baseline,
  "method.json": EVIDENCE.method,
  "scenario.json": EVIDENCE.scenario,
};

type FrozenPack = { id: number; report_id: number; period: string; version: number; zip_sha256: string; files: { name: string; sha256: string; bytes: number }[] };

export function PackHandoff({ packs }: { packs: FrozenPack[] }) {
  const { me } = useApp();
  const { data: status } = useApi<{ enabled: boolean }>("/preview-handoff/status");
  const [choice, setChoice] = useState<number | null>(null);
  if (!status?.enabled || me?.role !== "OWNER") return null;
  const eligible = packs.filter((pack) => pack.files.some((file) => file.name === "baseline.json"));
  const selected = eligible.find((pack) => pack.id === choice) ?? eligible[0];
  const files = selected?.files.filter((file) => file.name in LABELS)
    .map((file) => ({ key: file.name, label: LABELS[file.name], sha256: file.sha256, bytes: file.bytes })) ?? [];
  return <Card id="handoff" className="grid gap-4 !p-5">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="m-0 text-lg font-bold">Bàn giao cho người duyệt</h2>
        <p className="mt-1 text-sm text-muted">Chọn phiên bản và từng tệp, theo dõi hạn, thu hồi quyền và nhận yêu cầu bổ sung.</p>
      </div>
      <Badge tone="warn">Demo nội bộ · Dữ liệu mẫu</Badge>
    </div>
    <Notice>Chỉ dùng người nhận giả lập. Quyền demo dựa trên liên kết có hạn và chỉ mở số liệu tổng hợp. Gói ZIP nội bộ, dữ liệu tài xế và chứng từ thô không được chia sẻ qua liên kết.</Notice>
    {!selected && <Notice>Nạp dữ liệu mẫu, gửi báo cáo TEST vào duyệt rồi chốt gói để thử bàn giao.</Notice>}
    {selected && <>
      <Field label="Phiên bản chia sẻ"><select className={inputCls} value={selected.id} onChange={(event) => setChoice(Number(event.target.value))}>
        {eligible.map((pack) => <option key={pack.id} value={pack.id}>{monthLabel(pack.period)} · Gói v{pack.version}</option>)}
      </select></Field>
      <GrantPanel key={selected.id} pack={{ id: selected.id, report_id: selected.report_id, sha256: selected.zip_sha256,
        manifest: { period: selected.period, report_version: selected.version, files, notice: "",
          missing: files.some((file) => file.key === "scenario.json") ? [] : [EVIDENCE.scenario] } }} />
    </>}
  </Card>;
}

function GrantPanel({ pack }: { pack: Pack }) {
  const { manifest } = pack;
  const grants = useApi<Grant[]>(`${PATH}/${pack.id}/grants`);
  const requests = useApi<{ id: number; category: EvidenceCategory; recipient: string; created_at: string }[]>(`${PATH}/${pack.id}/requests`);
  const [selected, setSelected] = useState(() => ["baseline.json"]);
  const [recipient, setRecipient] = useState("");
  const [purpose, setPurpose] = useState("");
  const [duration, setDuration] = useState(60);
  const [invite, setInvite] = useState<{ id: number; url: string } | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 10000);
    return () => window.clearInterval(timer);
  }, []);

  async function perform(action: string, task: () => Promise<void>) {
    setBusy(action);
    setError("");
    setMessage("");
    try { await task(); } catch (exception) { setError(errorText(exception)); } finally { setBusy(""); }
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

  return <section className="flex flex-col gap-4 rounded-xl border border-line bg-page p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="m-0 text-base font-bold">{monthLabel(manifest.period)} · Gói v{manifest.report_version}</h3>
        <p className="my-1 break-all font-mono text-xs text-muted">SHA-256 {pack.sha256}</p>
      </div>
    </div>
    <div className="grid gap-2 rounded-lg bg-white p-3 text-sm">
      <b>Chứng cứ demo đủ {manifest.files.length}/{Object.keys(LABELS).length} mục</b>
      <ul className="m-0 grid list-none gap-1 p-0 sm:grid-cols-2">
        {Object.entries(LABELS).map(([key, label]) => <li key={key}>{manifest.files.some((file) => file.key === key) ? "Có" : "Thiếu"} · {label}</li>)}
      </ul>
    </div>
    {manifest.missing.length > 0 && <Notice tone="warn">Chưa có trong gói: {manifest.missing.join(", ")}. Chạy kịch bản và chốt phiên bản mới để bổ sung.</Notice>}
    {error && <Notice tone="bad">{error}</Notice>}
    {message && <p role="status" className="m-0 text-sm">{message}</p>}
    <form onSubmit={issue} className="grid gap-3 sm:grid-cols-2">
      <Field label="Tên người duyệt giả lập"><input className={inputCls} value={recipient} onChange={(e) => setRecipient(e.target.value)} required minLength={2} maxLength={100} /></Field>
      <Field label="Mục đích chia sẻ"><input className={inputCls} value={purpose} onChange={(e) => setPurpose(e.target.value)} required minLength={5} maxLength={200} placeholder="Ví dụ: kiểm tra hồ sơ thay xe" /></Field>
      <fieldset className="m-0 rounded-lg border border-line px-3 pb-3 sm:col-span-2">
        <legend className="px-1 text-sm font-semibold">Tệp được phép tải</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {manifest.files.map((file) => <label key={file.key} className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={selected.includes(file.key)} onChange={(e) => {
              const checked = e.target.checked;
              setSelected((current) => checked ? [...current, file.key] : current.filter((key) => key !== file.key));
            }} />{file.label}
          </label>)}
        </div>
      </fieldset>
      <Field label="Thời hạn"><select className={inputCls} value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
        <option value={1}>1 phút (thử hết hạn)</option><option value={15}>15 phút</option><option value={60}>1 giờ</option><option value={1440}>24 giờ</option>
      </select></Field>
      <Button type="submit" className="self-end" disabled={!selected.length || !!busy} busy={busy === "issue"}>Tạo liên kết người duyệt</Button>
    </form>
    {invite && <div className="grid gap-2 rounded-lg border border-brand/30 bg-white p-3">
      <label className="text-sm font-semibold" htmlFor={`invite-${pack.id}`}>Liên kết người duyệt · sao chép ngay</label>
      <input id={`invite-${pack.id}`} className={inputCls} value={invite.url} readOnly onFocus={(e) => e.target.select()} />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => perform("copy", async () => {
          await navigator.clipboard.writeText(invite.url);
          setMessage("Đã sao chép liên kết.");
        })}>Sao chép liên kết</Button>
        <a href={invite.url} target="_blank" rel="noreferrer">Mở vai người duyệt ↗</a>
      </div>
    </div>}
    <div className="grid gap-2">
      <h4 className="m-0 text-sm font-bold">Quyền đã cấp</h4>
      {grants.error && <Notice tone="bad">{errorText(grants.error)}</Notice>}
      {grants.data?.length === 0 && <p className="m-0 text-sm text-muted">Chưa cấp quyền cho người duyệt.</p>}
      {grants.data?.map((grant) => {
        const remaining = Date.parse(grant.expires_at) - clock;
        const status = grant.status === "ACTIVE" && remaining <= 0 ? "EXPIRED" : grant.status;
        return <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-3" key={grant.id}>
        <div className="min-w-0 break-words text-sm">
          <b>{grant.recipient}</b> · {grant.purpose}
          <p className="m-0 text-muted">{grant.file_keys.length} tệp · Hết hạn {localDate(grant.expires_at)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={status === "ACTIVE" ? remaining <= 300000 ? "warn" : "ok" : "neutral"}>{status === "ACTIVE" ? remaining <= 300000 ? "Sắp hết hạn" : "Đang mở" : status === "REVOKED" ? "Đã thu hồi" : "Hết hạn"}</Badge>
          {status === "ACTIVE" && <Button variant="danger" busy={busy === `r${grant.id}`} onClick={() => perform(`r${grant.id}`, async () => {
            await api(`/preview-handoff/grants/${grant.id}/revoke`, { json: {} });
            if (invite?.id === grant.id) setInvite(null);
            await grants.reload();
          })}>Thu hồi</Button>}
        </div>
      </div>;
      })}
    </div>
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="m-0 text-sm font-bold">Yêu cầu bổ sung chứng cứ</h4>
        <Button variant="ghost" onClick={() => requests.reload()}>Làm mới</Button>
      </div>
      {requests.error && <Notice tone="bad">{errorText(requests.error)}</Notice>}
      {requests.data?.length === 0 && <p className="m-0 text-sm text-muted">Chưa có yêu cầu.</p>}
      {requests.data?.map((request) => <p key={request.id} className="m-0 break-words rounded-lg bg-white p-3 text-sm">
        <b>{EVIDENCE[request.category]}</b> · {request.recipient} · {localDate(request.created_at)}
      </p>)}
    </div>
  </section>;
}
