/* eslint-disable @typescript-eslint/no-explicit-any */
import { fmtLang } from "./fmt";
import type { Lang, LocalizedText } from "./i18n";
export const API = "/api/v1";

export class ApiError extends Error {
  constructor(public status: number, public body: any) {
    super(body?.message ?? `HTTP ${status}`);
  }
}

type Opts = { method?: string; json?: unknown; form?: FormData; invite?: string };

export async function raw(path: string, opts: Opts = {}): Promise<Response> {
  const headers = new Headers();
  if (opts.json !== undefined) headers.set("content-type", "application/json");
  if (opts.invite) headers.set("Authorization", `Bearer ${opts.invite}`);
  const res = await fetch(`${API}${path}`, {
    method: opts.method ?? (opts.json !== undefined || opts.form ? "POST" : "GET"),
    credentials: opts.invite ? "omit" : "same-origin",
    cache: opts.invite ? "no-store" : "default",
    headers,
    body: opts.json !== undefined ? JSON.stringify(opts.json) : opts.form,
  });
  if (!res.ok) {
    let body: any = null;
    try {
      body = await res.json();
    } catch {}
    throw new ApiError(res.status, body);
  }
  return res;
}

export async function api<T = any>(path: string, opts: Opts = {}): Promise<T> {
  return (await raw(path, opts)).json();
}

/** Tải tệp về máy; trả SHA-256 máy chủ ghi ở header (nếu có). */
export async function download(path: string, fallbackName: string, opts: Opts = {}): Promise<string | null> {
  const res = await raw(path, opts);
  const blob = await res.blob();
  const cd = res.headers.get("content-disposition") ?? "";
  const name = /filename="([^"]+)"/.exec(cd)?.[1] ?? fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return res.headers.get("x-content-sha256");
}

const EN: Readonly<Record<string, string>> = {
  no_session: "Your session has expired. Reload the page to start again.",
  forbidden_role: "Your current role is not allowed to do this.",
  bad_code: "Wrong admin code.",
  too_many_attempts: "Too many wrong attempts. Try again in 15 minutes.",
  admin_disabled: "The server has no admin code configured (TESTER_ADMIN_CODE_SHA256).",
  maker_checker: "The creator cannot approve their own factor. Sign in as admin in another session to approve.",
  factor_invalid: "This factor cannot be approved: check unit and boundary (WTW only).",
  blockers_open: "Critical exceptions are still open in Data quality.",
  test_factors: "Cannot publish: the run uses TEST / ILLUSTRATIVE factors. An approved real factor is required.",
  dqi_low_reason: "DQI is below 60: the owner must add a reason before publishing.",
  no_data: "This period has no trip and fuel/electricity data yet.",
  vehicle_in_use: "These vehicles already have trips, fuel or GPS data; revert those imports first.",
  invalid_transition: "This action is not allowed in the current status.",
  validation_error: "Some fields are invalid. Please check them.",
  not_found: "Not found.",
  reason_required: "Please give a reason (at least 5 characters).",
  bad_file_type: "Only .csv or .xlsx files are accepted.",
  file_too_large: "The file is too large.",
  already_resolved: "This exception has already been resolved.",
  report_not_reviewed: "Only a report in REVIEW or PUBLISHED can be frozen into a pack.",
  not_in_manifest: "This file is not part of the frozen pack.",
  integrity_error: "A stored pack file failed its SHA-256 check. Download blocked; contact the administrator.",
  bad_action: "This resolution does not apply to this exception.",
  empty_file: "The file is empty.",
  bad_file_signature: "The file is not a valid XLSX workbook.",
  macro_found: "Files containing macros are not accepted.",
  bad_encoding: "Save the CSV with UTF-8 encoding.",
  malware_found: "The file was blocked because it matched a malware signature.",
  unknown_template: "Unknown import template.",
  import_id_conflict: "This import identifier is already linked to another file or template.",
  import_id_unavailable: "The previous import result is not ready yet.",
  duplicate_plate: "This number plate is already in the fleet. Edit it in Fleet if needed.",
  unknown_vehicle_type: "Choose an available vehicle type.",
  unknown_fuel_type: "Choose an available fuel type.",
  run_not_completed: "Reports can only be created from completed calculations.",
  not_a_number: "Enter a valid number.",
  bad_validity: "The end date must be later than the start date.",
  preview_disabled: "Demo sharing is disabled.",
  file_scope: "Choose files from the frozen version only.",
  grant_fields: "Enter the recipient and purpose of sharing.",
  invite_required: "Use the recipient link to open the dossier.",
  invalid_invite: "This invitation link is invalid.",
  grant_denied: "Access has expired, has been revoked or does not include this file.",
  boundary_double_count: "WTW already includes WTT and TTW. Do not add these boundaries again.",
  missing_factor: "The selected period has no valid factor for this energy source.",
  negative_consumption: "Closing stock exceeds opening stock plus purchases. Check your stock figures.",
  missing_inputs: "Complete the required scenario inputs.",
  bad_inputs: "Check the scenario inputs. Vehicle count must be positive and costs must not be negative.",
};

export function errorText(e: unknown, lang: Lang = fmtLang()): string {
  const en = lang === "en";
  if (e instanceof ApiError) {
    if (en && typeof e.body?.code === "string" && Object.hasOwn(EN, e.body.code)) return EN[e.body.code];
    if (!en && typeof e.body?.message === "string") return e.body.message;
    if (e.status >= 500) return en ? "Server error. Please try again later." : "Máy chủ gặp lỗi. Hãy thử lại sau.";
  }
  if (e instanceof TypeError) return en ? "Network error. Please try again." : "Mất kết nối mạng. Hãy thử lại.";
  return en ? "The action failed." : "Không thực hiện được.";
}

export const errorMessage = (error: unknown): LocalizedText => [errorText(error, "vi"), errorText(error, "en")];
