import { locale } from "./fmt";
import type { LocalizedText } from "./i18n";

export type EvidenceCategory = "baseline" | "method" | "scenario" | "quote";
export const EVIDENCE: Record<EvidenceCategory, LocalizedText> = {
  baseline: ["Đường cơ sở phát thải", "Emissions baseline"],
  method: ["Hệ số và chất lượng dữ liệu", "Factors and data quality"],
  scenario: ["Kịch bản thay xe", "Vehicle replacement scenario"],
  quote: ["Báo giá đầu tư tham chiếu", "Indicative investment quote"],
};

export const EVIDENCE_FILES: Readonly<Record<string, EvidenceCategory>> = {
  "baseline.json": "baseline", "method.json": "method", "scenario.json": "scenario",
};

export type PackFile = { key: string; label: string; sha256: string; bytes: number };
export type Pack = {
  id: number;
  report_id: number;
  sha256: string;
  manifest: { period: string; report_version: number; notice: string; missing: string[]; files: PackFile[] };
};
export type Grant = {
  id: number;
  recipient: string;
  purpose: string;
  expires_at: string;
  status: "ACTIVE" | "EXPIRED" | "REVOKED";
  file_keys: string[];
};

export function localDate(utc: string) {
  return new Intl.DateTimeFormat(locale(), { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(utc));
}
