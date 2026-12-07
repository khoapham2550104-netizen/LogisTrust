"use client";
import { ChatThread } from "@/components/Chat";
import { Shell } from "@/components/Shell";
import { Card } from "@/components/ui";
import { useI18n } from "@/lib/i18n";

export default function AssistantPage() {
  const { translate } = useI18n();
  return (
    <Shell eyebrow={translate("assistant.reference")} title={translate("assistant.logistrust-assistant")}
      sub={translate("assistant.questions-on-usage-the-data")}>
      <Card className="overflow-hidden !p-0"><div className="h-[calc(100vh-280px)] min-h-[460px]"><ChatThread full /></div></Card>
    </Shell>
  );
}
