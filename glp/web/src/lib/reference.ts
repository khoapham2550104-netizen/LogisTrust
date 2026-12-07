import type { Lang } from "./i18n";

type Entry = { group: string; code: string; title: string; summary: string; gate: string; unverified: string; url: string };
type LegalTranslation = readonly [title: string, summary: string, unverified?: string];

const groups: Readonly<Record<string, string>> = {
  "Phương pháp và tiêu chuẩn": "Methods and standards",
  "Kiểm kê khí nhà kính": "Greenhouse gas inventories",
  "Tài trợ đội xe xanh": "Green fleet finance",
  "Dữ liệu cá nhân, an ninh mạng, lưu trữ": "Personal data, cybersecurity and retention",
  "Trí tuệ nhân tạo": "Artificial intelligence",
  "Thương mại, thanh toán, thuế": "Commerce, payments and tax",
  "Vận tải đường bộ (tham chiếu nghiệp vụ)": "Road transport reference",
};

const legal: Readonly<Record<string, LegalTranslation>> = {
  "GLEC v3.3": ["GLEC Framework v3.3 — Smart Freight Centre", "LogisTrust references this logistics emissions method. Check Smart Freight Centre’s terms for embedding default values in software and chatbots (G8). Consider SFC Certification for the calculation engine.", "Licence terms for commercial software and chatbots are unverified."],
  "ISO 14083:2023": ["ISO 14083:2023 — Quantifying greenhouse gas emissions from transport chains", "Used alongside GLEC. Purchase the standard and keep its full text out of the assistant’s knowledge base."],
  "TCVN ISO 14083:2025": ["TCVN ISO 14083:2025", "Vietnamese adoption of ISO 14083. Identical adoption (IDT) remains unverified pending the Ministry of Science and Technology’s publication decision number (G10).", "IDT equivalence is unverified."],
  "QĐ 2626/QĐ-BTNMT": ["Decision 2626/QĐ-BTNMT of 10 October 2022", "Official candidate factor source. The energy appendix includes diesel. IPCC fuel-combustion factors cover TTW rather than WTW. Factors need independent approval before use (G1).", "Official gazette link pending."],
  "Hệ số lưới điện": ["Vietnam grid emissions factors — Department of Climate Change", "Published annually. The 2022 factor is 0.6766 tCO₂/MWh. Electric vehicles do not default to zero emissions. Grid factors have a geography, period and version (G1).", "Official factors for 2023 and 2024 are unverified."],
  "NĐ 06/2022/NĐ-CP": ["Decree 06/2022/NĐ-CP, amended by Decree 119/2025, and Decision 42/2026/QĐ-TTg", "Greenhouse gas mitigation. Decision 42/2026 lists facilities subject to inventory requirements, including 53 transport facilities. This is an operational reference for the application.", "Applicability to individual carriers is unverified."],
  "QĐ 876/QĐ-TTg": ["Decision 876/QĐ-TTg", "Operational reference for the green energy transition in transport."],
  "QĐ 46/2026/QĐ-TTg": ["Decision 46/2026/QĐ-TTg, Appendix I, Section B", "Green project categories include low- and zero-emission vehicles, energy infrastructure and charging services. The Readiness Pack provides a cross-reference. LogisTrust prepares the data only.", "Official gazette link pending."],
  "QĐ 21/2025/QĐ-TTg": ["Decision 21/2025/QĐ-TTg", "Independent organisations confirm green projects. LogisTrust prepares the supporting data.", "Official gazette link pending."],
  "TT 17/2022/TT-NHNN": ["Circular 17/2022/TT-NHNN, amended by Circular 35/2026/TT-NHNN", "Environmental risk management in lending. The Readiness Pack prepares the environmental risk information referred to by the circular.", "Official gazette link for Circular 35/2026 pending."],
  "Luật 91/2025/QH15": ["Personal Data Protection Law 91/2025/QH15 and Decree 356/2025/NĐ-CP", "GPS data linked to drivers is sensitive personal data. Store it separately with strong encryption, restricted access and audit logging. Overseas AI processing should use content free of personal data. Otherwise, cross-border data transfer documentation is required.", "The relevant article of Decree 356/2025 remains unverified."],
  "Luật 116/2025/QH15": ["Cybersecurity Law 116/2025/QH15 and Decree 333/2026/NĐ-CP", "System logs must be retrievable for at least 12 months. Data subject to domestic retention is kept for at least 24 months (G7). The MVP keeps all data, backups and logs on infrastructure in Vietnam.", "The relevant article of Decree 333/2026 (19 or 20) is unverified."],
  "Luật 134/2025/QH15": ["Artificial Intelligence Law 134/2025/QH15, Decree 142/2026/NĐ-CP and Decision 33/2026/QĐ-TTg", "Disclose AI interactions and label AI output, including OCR and mapping suggestions. The law took effect on 1 March 2026. Decision 33/2026 lists high-risk categories and took effect on 15 August 2026. Driver alerts are internal signals only.", "The individual categories in Decision 33/2026 are unverified."],
  "Luật 122/2025/QH15": ["E-commerce Law 122/2025/QH15, Decree 248/2026/NĐ-CP and Decree 52/2024/NĐ-CP", "LogisTrust sells its own SaaS. It does not operate a marketplace, hold funds or collect or disburse payments for others."],
  "Luật 108/2025/QH15": ["Tax Administration Law 108/2025/QH15, Decree 254/2026/NĐ-CP and Circular 91/2026/TT-BTC", "Electronic invoices apply to SaaS packages. A payment gateway receipt is separate from the invoice.", "The invoice timing for SaaS subscriptions is unverified."],
  "Luật 35/2024/QH15": ["Road Law 35/2024", "Operational reference for road transport."],
  "Luật 36/2024/QH15": ["Road Traffic Order and Safety Law 36/2024, amended by Law 118/2025", "Maximum continuous driving time is four hours. The product avoids hard-coding 10-hour or 48-hour limits."],
  "NĐ 158/2024/NĐ-CP": ["Decree 158/2024/NĐ-CP, amended by Decree 218/2026/NĐ-CP", "Commercial road transport."],
  "NĐ 319/2026/NĐ-CP": ["Decree 319/2026/NĐ-CP", "Journey monitoring devices. Effective on 1 July 2027."],
  "NĐ 34/2024/NĐ-CP": ["Decree 34/2024/NĐ-CP", "Transport of dangerous goods is outside the MVP scope and requires legal review."],
};

export function referenceGroup(group: string, lang: Lang) {
  return lang === "en" && Object.hasOwn(groups, group) ? groups[group] : group;
}

export function referenceEntry(entry: Entry, lang: Lang): Entry {
  if (lang === "vi" || !Object.hasOwn(legal, entry.code)) return entry;
  const [title, summary, unverified] = legal[entry.code];
  return { ...entry, title, summary, unverified: unverified ?? "" };
}

const guide: Readonly<Record<string, readonly [title: string, excerpt: string]>> = {
  "Ba đầu ra": ["Three outputs", "LogisTrust imports fleet, fuel, charging and waybill data, normalises it and calculates emissions with reference to GLEC Framework v3.3 and ISO 14083:2023. The Logistics Carbon Report covers totals and intensity by period, vehicle, trip and customer. The Data Quality Index is an internal 0–100 score. The Green Fleet Financing Readiness Pack supports document preparation. These outputs confer no certification, credit rating, loan approval or green project confirmation."],
  "Công thức": ["Calculation formula", "Emissions E (kgCO₂e) equal activity data times the emission factor. Transport activity (tkm) equals cargo mass in tonnes times distance in kilometres, summed by leg. Intensity I (gCO₂e/tkm) equals E × 1,000 / tkm. With zero tkm, intensity is unavailable. The MVP covers domestic road freight on a WTW basis. Do not add WTT or TTW again."],
  "Cấp phương pháp Tier": ["Method tiers", "Tier A uses actual fuel or electricity consumption times the factor, from issue logs, per-vehicle readings or stock reconciliation. Tier B uses kilometres times a verified vehicle consumption rate times the factor. Tier C is deferred. Manual estimates must be labelled and record the reason, author and evidence. Purchase invoices do not record consumption. Do not split unassigned fuel evenly across vehicles."],
  "Phân bổ và leg rỗng": ["Allocation and empty legs", "Empty legs still contribute emissions. Vehicle emissions are allocated to legs by vehicle-kilometres, then to waybills by their share of tkm. In a multi-drop trip, use the cargo still on board for each leg. Use actual cargo mass and travelled distance. Map distances are labelled ROUTE_ESTIMATE."],
  "Kiểm tra mức tiêu hao L/100 km": ["Consumption range checks", "Each vehicle type has an L/100 km or kWh/100 km band. Out-of-band records are marked SUSPECT, enter the exception queue and reduce DQI plausibility. For example, 400 litres over 250 km is 160 L/100 km and outside the truck band."],
  "Bộ ví dụ chuẩn": ["Golden examples", "With sample factors of 3.00 kgCO₂e/L for diesel and 0.65 kgCO₂e/kWh for electricity, a trip using 80 L across 250 km with 20 t produces 5,000 tkm, 240 kgCO₂e and 48 gCO₂e/tkm. Three waybills at 6,000, 5,000 and 4,000 tkm split 900 kgCO₂e into 360, 300 and 240 kg. Using 240 kWh across 6,000 tkm gives 156 kgCO₂e and 26 gCO₂e/tkm. Stock of 80 + 500 − 130 = 450 L gives 1,350 kgCO₂e."],
  "Công thức DQI": ["DQI formula", "DQI is 25% completeness, 20% plausibility, 20% traceability, 10% timeliness and 25% reconciliation. Records are weighted by their contribution to emissions. Reconciliation gives Tier A 100, Tier B 60, Tier C 30 and estimates 0. Timeliness uses the import window after the period. Scores of 80 or more publish normally. Scores from 60 to 79 carry a warning. Below 60 the owner must provide a reason and the report is marked low DQI."],
  "Quy trình nhập": ["Import workflow", "The five core CSV or XLSX templates are vehicles, trips, shipments, fuel and electricity, imported in that order. The source specifies a 5 MB limit. Files are validated and scanned, and originals are stored by SHA-256. Errors list the row number and can be downloaded. Reimporting an identical file does not create duplicate records. Existing plates are not overwritten and duplicate invoices are skipped."],
  "Xử lý tình huống": ["Handling exceptions", "Missing cargo mass requires a waybill or confirmation that the leg was empty. Unassigned fuel stays at depot level. A missing or expired factor blocks calculation. Estimated data is marked and reduces DQI. Critical exceptions block calculation until resolved with a reason. Changes are audited."],
  "Phiên bản và phát hành": ["Versioning and publishing", "Each calculation uses a frozen input snapshot and records the method, factor set, DQI version and hashes. Published reports are immutable. A correction creates a new calculation and a new report version and supersedes the previous version. Illustrative factors can be calculated but block publication. The dashboard shows the period, run, method, factor set, boundary, DQI and estimated share."],
  "Tám phần của gói": ["The eight sections of the pack", "The pack includes the company profile, fleet baseline, emissions baseline and DQI, investment plan, scenario results, source evidence, a green project cross-reference and a manifest with file hashes. The cross-reference cites Decisions 46/2026 and 21/2025 and Circular 17/2022 as amended by Circular 35/2026. Green project confirmation and lending decisions belong to the relevant organisations."],
  "Thay xe diesel bằng xe điện": ["Replacing diesel vehicles with electric vehicles", "The reduction is baseline emissions minus scenario emissions. The percentage divides that reduction by baseline emissions. Required inputs include vehicles replaced, annual distance, diesel and electric consumption, diesel and grid factors, and investment cost. Manufacturer consumption is an estimate. The result covers operation, presents a range and is marked as a scenario."],
  "GPS và tài xế": ["GPS and drivers", "Location history linked to an identifiable driver is sensitive personal data. It is stored separately with encryption, restricted permissions and logging, and is kept outside the assistant’s shared knowledge base. Raw coordinates require restricted access and are rounded for display, export and sharing. The referenced text describes demo GPS availability."],
};

export function assistantExcerpt(text: string, source: string) {
  const ref = source.split(" — ").at(-1) ?? "";
  if (Object.hasOwn(guide, ref)) {
    const [label, excerpt] = guide[ref];
    const days = ref === "Công thức DQI" ? text.match(/trong (\d+) ngày/u)?.[1] : undefined;
    return { label, text: days ? excerpt.replace("the import window", `a ${days}-day import window`) : excerpt };
  }
  if (Object.hasOwn(legal, ref)) {
    const [title, summary, unverified] = legal[ref];
    const gate = text.match(/ Gate (L\d+)\./u)?.[1];
    return { label: title, text: [summary, gate ? `Gate ${gate}.` : "", unverified].filter(Boolean).join(" ") };
  }
  if (ref.startsWith("Template ")) {
    const columns = text.match(/Cột bắt buộc: (.*?)\. Cột tùy chọn: (.*?)\./u);
    if (columns) return { label: ref, text: `Required columns: ${columns[1]}. Optional columns: ${columns[2]}. See Data import for template instructions and validation rules.` };
  }
}
