"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { assistantExcerpt } from "@/lib/reference";
import { useI18n, type LocalizedText } from "@/lib/i18n";
import { Ico } from "./icons";
import { Button, cx, inputCls } from "./ui";

// Kho tài liệu của trợ lý là tiếng Việt, nên câu gợi ý gửi đi luôn là tiếng Việt; chỉ nhãn hiển thị đổi theo ngôn ngữ.
const SUGGEST: [string, string][] = [
  ["DQI tính thế nào?", "How is DQI calculated?"],
  ["Hóa đơn mua nhiên liệu có phải lượng tiêu thụ không?", "Is a fuel purchase invoice the same as consumption?"],
  ["Template trips.csv cần những cột nào?", "Which columns does trips.csv need?"],
  ["Readiness Pack gồm những gì?", "What is in the Readiness Pack?"],
];

export function ChatThread({ full }: { full?: boolean }) {
  const { translate, tr, lang } = useI18n();
  const [msgs, setMsgs] = useState<{ role: string; text: string; sources?: { label: string }[]; grounded?: boolean; error?: LocalizedText }[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [msgs, busy]);
  async function ask(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    setQ("");
    setBusy(true);
    setMsgs((m) => [...m, { role: "user", text: question }]);
    try {
      const r = await api("/assistant/ask", { json: { question } });
      setMsgs((m) => [...m, { role: "ai", text: r.answer, sources: r.sources, grounded: r.grounded }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "ai", text: "", error: errorMessage(e) }]);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={cx("flex min-h-0 flex-col", full ? "h-full" : "h-[min(34rem,calc(100dvh-7rem))] overflow-y-auto")}>
      <p className="m-0 border-b border-line bg-warn-soft px-4 py-2 text-[13px]">
        <b>{translate("chat.you-are-asking-an-ai")}</b>{" "}
        {translate("chat.answers-are-cited-excerpts-from")}
      </p>
      <div ref={box} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {msgs.length === 0 && <p className="m-0 text-[14px] text-muted">{translate("chat.ask-about-data-import-emission")}</p>}
        {msgs.map((m, i) => {
          if (m.role === "user") return <div key={i} dir="auto" className="ml-auto max-w-[86%] rounded-[14px_14px_4px_14px] bg-brand px-4 py-2.5 text-[15px] text-white">{m.text}</div>;
          return <div key={i} className="motion-state flex max-w-[94%] flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-muted">{translate("chat.extracted-by-the-ai-assistant")}</span>
              <div className="whitespace-pre-line rounded-[14px_14px_14px_4px] bg-page px-4 py-2.5 text-[14.5px] leading-relaxed">
                {m.error ? tr(...m.error) : !m.grounded ? (
                  m.text === "Hãy đặt câu hỏi cụ thể hơn." ? translate("chat.please-ask-a-more-specific")
                    : translate("chat.logistrust-has-no-verified-source")
                ) : m.text.split("\n\n").map((section, j) => {
                  const source = m.sources?.[j]?.label ?? "";
                  const en = lang === "en" ? assistantExcerpt(section, source) : undefined;
                  return <div key={j} className="mb-3 last:mb-0">
                    {lang === "vi" ? section : en?.text ?? <details><summary>{translate("chat.view-the-vietnamese-source-excerpt")}</summary><p lang="vi">{section}</p></details>}
                    <small className="mt-1 block text-muted">{translate("methods.source")}: {lang === "vi" ? source : en?.label ?? "LogisTrust"}</small>
                  </div>;
                })}
              </div>
            </div>;
        })}
        {busy && <div className="w-16 animate-pulse rounded-[14px] bg-page px-4 py-2 text-muted">…</div>}
      </div>
      <div className="flex flex-col gap-2 border-t border-line p-3">
        <div className="flex flex-wrap gap-1.5">
          {SUGGEST.map(([vi, en]) => <button key={vi} onClick={() => ask(vi)} className="min-h-9 rounded-control border border-control bg-surface px-3 py-1 text-xs leading-snug transition-colors hover:bg-page">{tr(vi, en)}</button>)}
        </div>
        <form className="flex gap-2" onSubmit={(e) => (e.preventDefault(), ask(q))}>
          <label htmlFor="ask" className="sr-only">{translate("chat.question")}</label>
          <input id="ask" value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} className={cx(inputCls, "min-w-0")} placeholder={translate("chat.type-a-question")} />
          <Button type="submit" busy={busy}>{translate("chat.send")}</Button>
        </form>
      </div>
    </div>
  );
}

export function ChatWidget() {
  const { translate } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className="no-print fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <div className="motion-pop w-[min(420px,calc(100vw-32px))] overflow-hidden rounded-panel border border-line bg-surface shadow-float">
          <div className="flex items-center justify-between gap-2 border-b border-line py-1 ps-4 pe-2">
            <b>{translate("assistant.logistrust-assistant")}</b>
            <button onClick={() => setOpen(false)} aria-label={translate("chat.close")} className="grid size-11 shrink-0 place-items-center rounded-control text-muted transition-colors hover:bg-page hover:text-ink"><Ico name="close" /></button>
          </div>
          <ChatThread />
        </div>
      )}
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={translate("chat.ask-the-assistant")} title={translate("chat.ask-the-assistant")}
        className="flex size-12 items-center justify-center rounded-full bg-navy text-white shadow-float transition-colors hover:bg-navy-2">
        <Ico name="chat" size={22} />
      </button>
    </div>
  );
}
