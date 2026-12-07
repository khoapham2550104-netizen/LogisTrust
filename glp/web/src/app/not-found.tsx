"use client";

import { LangSwitch, LinkButton } from "@/components/ui";
import { useI18n } from "@/lib/i18n";

export default function NotFound() {
  const { translate } = useI18n();
  return (
    <main className="mx-auto grid min-h-dvh max-w-2xl content-center px-4 py-8">
      <section className="scene-intro">
        <div className="mb-5 flex items-center justify-between gap-3">
          <b className="text-brand-ink">LogisTrust</b>
          <LangSwitch />
        </div>
        <h1 className="scene-title motion-headline m-0 font-semibold">
          <span>{translate("not-found.page-not-found")}</span>
        </h1>
        <p className="motion-intro-copy mb-5 text-muted">{translate("not-found.check-the-address-or-return")}</p>
        <LinkButton href="/">{translate("not-found.back-to-overview")}</LinkButton>
      </section>
    </main>
  );
}
