"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import { Shell } from "@/components/Shell";
import { Badge, Card, Icon, inputCls, Loading, Notice } from "@/components/ui";
import { useApi } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { referenceEntry, referenceGroup } from "@/lib/reference";

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/đ/g, "d");

export default function LegalPage() {
  const { translate } = useI18n();
  return (
    <Shell eyebrow={translate("assistant.reference")} title={translate("legal.legal-library")}
      sub={translate("legal.regulations-and-standards-referenced-by")}>
      <Inner />
    </Shell>
  );
}

function Inner() {
  const { translate, lang } = useI18n();
  const { data } = useApi<any[]>("/legal");
  const [q, setQ] = useState("");
  const list = useMemo(() => (data ?? []).filter((x) => {
    const en = referenceEntry(x, "en");
    const search = fold(`${x.code} ${x.title} ${x.summary} ${x.group} ${en.title} ${en.summary} ${referenceGroup(x.group, "en")}`);
    return !q.trim() || fold(q.trim()).split(/\s+/).every((term) => search.includes(term));
  }), [data, q]);
  if (!data) return <Loading />;
  const groups = [...new Set(list.map((x) => x.group))];
  return (
    <>
      <Notice tone="warn">{translate("legal.this-is-a-product-level")}
      </Notice>
      <label className="relative block">
        <span className="sr-only">{translate("legal.search")}</span>
        <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputCls} pl-10`} placeholder={translate("legal.search-vietnamese-keywords-with-or")} />
      </label>
      {groups.map((g) => (
        <section key={g} className="flex flex-col gap-3">
          <h2 className="m-0 text-[18px] font-bold">{referenceGroup(g, lang)}</h2>
          {list.filter((x) => x.group === g).map((record) => referenceEntry(record, lang)).map((x) => (
            <Card key={x.code} className="flex flex-col gap-1.5 !p-4">
              <div className="flex flex-wrap items-center gap-2">
                <b className="text-[15.5px]">{x.title}</b>
                {x.gate && <Badge tone="info">{translate("legal.gate", x.gate)}</Badge>}
                {x.unverified && <Badge tone="warn">{translate("legal.not-verified")}</Badge>}
              </div>
              <p className="m-0 text-[14px] leading-relaxed">{x.summary}</p>
              {x.unverified && <p className="m-0 text-[13px] text-warn">{x.unverified}</p>}
              {x.url && <a href={x.url} target="_blank" rel="noreferrer" className="text-[13.5px] font-semibold">{translate("legal.open-source")}</a>}
            </Card>
          ))}
        </section>
      ))}
      {list.length === 0 && <Notice>{translate("legal.no-matching-documents")}</Notice>}
    </>
  );
}
