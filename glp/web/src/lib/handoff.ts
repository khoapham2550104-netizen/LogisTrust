export const EVIDENCE = {
  baseline: "Baseline phát thải",
  method: "Hệ số và chất lượng dữ liệu",
  scenario: "Kịch bản thay xe",
  quote: "Giá báo đầu tư tham chiếu",
};

export type EvidenceCategory = keyof typeof EVIDENCE;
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
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(utc));
}
