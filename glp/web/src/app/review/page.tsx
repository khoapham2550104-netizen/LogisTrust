"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Card, Field, inputCls, Notice } from "@/components/ui";
import { api, download, errorText } from "@/lib/api";
import { monthLabel, vn } from "@/lib/fmt";
import { EVIDENCE, type EvidenceCategory, type Grant, type PackFile, localDate } from "@/lib/handoff";

type Review = { grant: Grant; period: string; report_version: number; files: PackFile[] };
type Baseline = { kgco2e: string; tkm: string; intensity: string | null; boundary: string; method_version: string; result_sha256: string };

export default function ReviewerPage() {
  const [token, setToken] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [baseline, setBaseline] = useState<Baseline | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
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
    setError("");
    if (!token) return;
    let active = true;
    setBusy("open");
    api<Review>("/preview-review", { invite: token })
      .then((record) => { if (active) setReview(record); })
      .catch((exception) => { if (active) setError(errorText(exception)); })
      .finally(() => { if (active) setBusy(""); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (!review) return;
    const remaining = Math.max(0, Date.parse(review.grant.expires_at) - Date.now());
    const expiry = window.setTimeout(() => {
      setReview(null);
      setBaseline(null);
      setError("Quyền truy cập đã hết hạn. Liên hệ chủ hồ sơ để được cấp lại.");
    }, remaining);
    return () => window.clearTimeout(expiry);
  }, [review]);

  async function act(action: string, task: () => Promise<void>) {
    setBusy(action);
    setError("");
    setMessage("");
    try { await task(); } catch (exception) {
      setBaseline(null);
      setError(errorText(exception));
    } finally { setBusy(""); }
  }

  return <main className="mx-auto grid min-h-screen max-w-3xl content-start gap-5 px-4 py-10 sm:px-8">
    <header>
      <div className="mb-3 flex flex-wrap items-center gap-3"><b className="text-brand">LogisTrust</b><Badge tone="warn">Người duyệt giả lập</Badge></div>
      <h1 className="m-0 text-3xl font-bold">Hồ sơ tài trợ đội xe</h1>
      <p className="mt-2 text-muted">Kiểm tra bằng chứng được nhà xe chia sẻ và yêu cầu bổ sung nếu cần.</p>
    </header>
    <Notice tone="warn">Dữ liệu minh họa. Quyền mở tệp dựa trên liên kết thử nghiệm và có thể bị thu hồi.</Notice>
    {busy === "open" && <p role="status">Đang kiểm tra quyền truy cập…</p>}
    {!token && <Notice>Mở liên kết do chủ hồ sơ tạo từ trang Tài trợ đội xe xanh.</Notice>}
    {error && <Notice tone="bad">{error}</Notice>}
    {message && <p role="status" className="m-0 text-brand-dark">{message}</p>}
    {review && <Card className="grid gap-4">
      <div>
        <h2 className="m-0 text-xl font-bold">{monthLabel(review.period)} · Báo cáo v{review.report_version}</h2>
        <p className="mt-1 break-words text-sm text-muted">{review.grant.recipient} · {review.grant.purpose} · Hết hạn {localDate(review.grant.expires_at)}</p>
      </div>
      <div className="grid gap-2">
        {review.files.map((file) => <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-page p-3" key={file.key}>
          <div className="min-w-0"><b>{file.label}</b><p className="my-1 break-all font-mono text-xs text-muted">SHA-256 {file.sha256}</p></div>
          <div className="flex flex-wrap gap-2">
            {file.key === "baseline.json" && <Button variant="ghost" busy={busy === "baseline"} onClick={() => act("baseline", async () => {
              setBaseline(await api<Baseline>("/preview-review/files/baseline.json", { invite: token }));
            })}>Xem baseline</Button>}
            <Button variant="secondary" busy={busy === file.key} onClick={() => act(file.key, async () => {
              await download(`/preview-review/files/${file.key}`, file.key, { invite: token });
            })}>Tải tệp</Button>
          </div>
        </div>)}
      </div>
      {baseline && <div className="grid gap-2 rounded-xl border border-line p-4">
        <h3 className="m-0 font-bold">Baseline đã chốt</h3>
        <p className="m-0">{vn(baseline.kgco2e, 2)} kgCO₂e · {vn(baseline.tkm, 0)} tấn-km · {baseline.intensity ? `${vn(baseline.intensity, 1)} gCO₂e/tấn-km` : "Cường độ N/A"}</p>
        <p className="m-0 break-all text-sm text-muted">{baseline.boundary} · {baseline.method_version} · SHA-256 kết quả {baseline.result_sha256}</p>
      </div>}
      <form className="grid gap-2 sm:grid-cols-[1fr_auto]" onSubmit={(event) => {
        event.preventDefault();
        void act("request", async () => {
          await api("/preview-review/requests", { invite: token, json: { category } });
          setMessage("Đã gửi yêu cầu bổ sung cho chủ hồ sơ.");
        });
      }}>
        <Field label="Cần bổ sung chứng cứ"><select className={inputCls} value={category} onChange={(event) => setCategory(event.target.value as EvidenceCategory)}>
          {Object.entries(EVIDENCE).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></Field>
        <Button type="submit" className="self-end" busy={busy === "request"}>Gửi yêu cầu</Button>
      </form>
    </Card>}
  </main>;
}
