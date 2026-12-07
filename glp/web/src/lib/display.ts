import type { Lang } from "./i18n";

const labels: Record<string, readonly [string, string]> = {
  DIESEL: ["Dầu diesel", "Diesel"], GASOLINE: ["Xăng", "Petrol"], ELECTRICITY: ["Điện", "Electricity"],
  GPS: ["GPS", "GPS"], ODO: ["Đồng hồ hành trình", "Odometer"], MAP: ["Bản đồ", "Map"],
  MANUAL: ["Nhập tay", "Manual"], CARRIER: ["Nhà vận tải", "Carrier"],
  DEFAULT: ["Mặc định", "Default"], NONE: ["Không có", "None"],
  VAN: ["Xe van", "Van"], TRUCK_LIGHT: ["Xe tải nhẹ", "Light truck"],
  TRUCK_MEDIUM: ["Xe tải trung", "Medium truck"], TRUCK_HEAVY: ["Xe tải nặng", "Heavy truck"],
  TRACTOR: ["Xe đầu kéo", "Tractor unit"],
  ACCEPT: ["Chấp nhận giá trị", "Accepted value"], ESTIMATE: ["Dùng giá trị ước tính", "Used estimated value"],
  MARK_EMPTY: ["Xác nhận chặng rỗng", "Confirmed empty leg"],
  "CHƯA PHÂN LOẠI": ["Chưa phân loại", "Unclassified"],
};

export const RULE_EN: Readonly<Record<string, string>> = {
  MASS_MISSING: "Missing cargo mass", NO_ACTIVITY: "Missing fuel or electricity data", RATE_OUT_OF_BAND: "Consumption out of range (SUSPECT)",
  NEGATIVE_STOCK: "Stock does not reconcile", MISSING_FACTOR: "No valid emission factor", SPECIAL_CARGO: "Special cargo",
  UNASSIGNED_FUEL: "Fuel not assigned to a vehicle", UNASSIGNED_ELECTRICITY: "Charging not assigned to a vehicle", ROUTE_ESTIMATE: "Estimated distance",
  GPS_DISTANCE_GAP: "Declared and GPS distances differ", GPS_SUSPECT: "Implausible GPS jump", SUBCON_NO_INTENSITY: "Subcontract without emission intensity",
};

export function dataLabel(value: string, lang: Lang) {
  return Object.hasOwn(labels, value) ? labels[value][lang === "vi" ? 0 : 1] : value;
}

const rowErrors: Readonly<Record<string, string>> = {
  ambiguous_number: "Number has both a period and a comma. Use one unambiguous decimal separator.",
  not_a_number: "Enter a valid number.",
  out_of_range: "Value is outside the allowed range.",
  bad_datetime: "Use YYYY-MM-DD HH:MM.",
  required: "A required value is missing.",
  duplicate_plate: "This plate already exists. Existing data was kept.",
  unknown_vehicle_type: "Unknown vehicle type.",
  unknown_fuel_type: "Unknown fuel type.",
  unknown_vehicle: "The plate is missing from the fleet. Import the vehicle first.",
  duplicate_leg: "This trip leg already exists.",
  end_before_start: "End time must be later than start time.",
  bad_distance_source: "Use GPS, ODO, MAP or MANUAL.",
  duplicate_waybill: "This waybill already exists.",
  unknown_trip: "Import the referenced trip first.",
  unmapped_unit: "Unit not recognised. Use t or kg for mass, or L for fuel.",
  bad_kind: "Use PURCHASE, CONSUMPTION, STOCK_OPEN or STOCK_CLOSE.",
  duplicate_invoice: "This invoice has already been imported.",
  duplicate_row: "This row duplicates an entry in the file.",
  null_island: "Invalid GPS position at 0,0. The point was skipped.",
  device_remapped: "This device is already assigned to another vehicle. Update the assignment in Fleet.",
  unknown_device: "The device has no vehicle assignment. Include the plate in its first row.",
  duplicate_point: "Duplicate device timestamp. The point was skipped.",
  bad_period: "Use YYYY-MM for the service period.",
  duplicate_trip: "This subcontracted trip already exists.",
  bad_data_source: "Use CARRIER, DEFAULT or NONE.",
  no_default_factor: "No approved default Tier C intensity. Leave it blank or use the carrier's figure.",
  missing_columns: "Required columns are missing.",
  bad_file_type: "Use CSV or XLSX.",
  bad_encoding: "Use a UTF-8 encoded CSV.",
  bad_file_signature: "This is not a valid XLSX workbook.",
  macro_found: "Files containing macros are not accepted.",
  malware_found: "The file was blocked because it matched a malware signature.",
  file_too_large: "The file is too large.",
  empty_file: "The file is empty.",
};

export function importIssue(issue: { code: string; field?: string; message: string }, lang: Lang) {
  if (lang === "vi") return issue.message;
  const detail = Object.hasOwn(rowErrors, issue.code) ? rowErrors[issue.code] : "This row could not be imported.";
  return issue.field ? `${issue.field} — ${detail}` : detail;
}

export function exceptionTarget(target: string, lang: Lang) {
  if (lang === "vi") return target;
  return target.replace(/^Chuyến thuê ngoài /, "Subcontracted trip ")
    .replace(/^Chuyến /, "Trip ").replace(/^Xe /, "Vehicle ").replace(/^Vận đơn /, "Waybill ")
    .replace(/^Thuê ngoài /, "Subcontracted ").replace(/^Đồng hồ /, "Meter ").replace(/^Kỳ /, "Period ");
}

const exceptionDetails: Readonly<Record<string, readonly [RegExp, string]>> = {
  ROUTE_ESTIMATE: [/^Quãng đường lấy từ (.+), không phải .+\.$/u, "Distance was taken from {0} rather than measured by odometer or GPS."],
  MASS_MISSING: [/^Leg có hàng /u, "This loaded leg has no waybill or cargo mass (NEEDS_DATA). Add a shipment or confirm the leg was empty. Design payload cannot substitute for cargo mass."],
  SPECIAL_CARGO: [/^Khai báo hàng đặc thù \((.+)\):/u, "Special cargo ({0}) requires separate legal review. Emissions are still calculated."],
  GPS_SUSPECT: [/^(\d+) đoạn GPS/u, "{0} implausible GPS segments were excluded because of speeds above 150 km/h or out-of-order timestamps."],
  GPS_DISTANCE_GAP: [/^Km khai báo trong chuyến (.+?) km, GPS ghi (.+?) km \(lệch (.+?)%, ngưỡng (.+?)%\)/u, "The trip reports {0} km and GPS shows {1} km (gap {2}%, threshold {3}%). Check the odometer or GPS and accept only with an explanation."],
  SUBCON_NO_INTENSITY: [/^Nhà thầu chưa cung cấp/u, "The carrier has not supplied emission intensity. The trip reports tonne-kilometres only."],
  UNASSIGNED_ELECTRICITY: [/^(.*?) chưa gắn với xe nào/u, "{0} is not assigned to a vehicle. It stays at depot or organisation level and is excluded from vehicle emissions."],
  UNASSIGNED_FUEL: [/^(.*?) chưa gắn với xe nào/u, "{0} is not assigned to a vehicle. It stays at depot or organisation level and is excluded from vehicle emissions."],
  NEGATIVE_STOCK: [/^Tồn cuối lớn hơn/u, "Closing stock exceeds opening stock plus purchases. Check the stock figures or accept an estimate with a reason."],
  NO_ACTIVITY: [/^Xe chạy (.+?) km trong kỳ nhưng chưa có lượng (.+?) tiêu thụ/u, "The vehicle travelled {0} km in the period with no measured {1} consumption or verified consumption rate."],
  RATE_OUT_OF_BAND: [/^(.+?), ngoài dải (.+?) của loại (.+?)\./u, "{0} is outside the {1} band for {2}. The record is marked SUSPECT and is awaiting review."],
  MISSING_FACTOR: [/^.*?(DIESEL|GASOLINE|ELECTRICITY).*?$/u, "No valid approved or illustrative factor was found for {0} in this period."],
};

export function exceptionDetail(code: string, text: string, lang: Lang) {
  if (lang === "vi") return text;
  const rule = Object.hasOwn(exceptionDetails, code) ? exceptionDetails[code] : undefined;
  const match = rule && text.match(rule[0]);
  if (!rule || !match) return "Check the source data or factor configuration for this exception.";
  const terms: Readonly<Record<string, string>> = { "bản đồ (ROUTE_ESTIMATE)": "a map estimate (ROUTE_ESTIMATE)", "nhập tay": "manual entry", "điện": "electricity", "nhiên liệu": "fuel" };
  const detail = rule[1].replace(/\{(\d+)\}/g, (_, i: string) => {
    const value = match[Number(i) + 1];
    return dataLabel(Object.hasOwn(terms, value) ? terms[value] : value, lang);
  });
  return code === "NO_ACTIVITY" && text.includes("Có hóa đơn mua") ?
    `${detail} A purchase invoice does not record consumption. Provide opening and closing stock or an issue log.` : detail;
}

const demoWords: Readonly<Record<string, string>> = {
  "Báo cáo từ dữ liệu mẫu": "Report generated from sample data",
  "Ví dụ chuẩn mục 3.2": "Golden examples, section 3.2",
  "Đặc tả GLP v1.1": "GLP specification v1.1",
  "Số minh họa, đặc tả GLP v1.1 mục 3.2": "Illustrative value from the GLP v1.1 specification, section 3.2",
  "Hệ số phát thải lưới điện Việt Nam năm 2022 do Cục Biến đổi khí hậu công bố (0,6766 tCO2/MWh) — theo đặc tả v1.1 G1":
    "2022 Vietnam grid emission factor from the Department of Climate Change (0.6766 tCO2/MWh), as cited in GLP v1.1 G1",
};

export const sampleText = (value: string, lang: Lang) =>
  lang === "en" && Object.hasOwn(demoWords, value) ? demoWords[value] : value;

type PlanItem = { topic: string; signal: string; suggestion: string };
const plans: Readonly<Record<string, { topic: string; signal: RegExp; reading: string; suggestion: string }>> = {
  "Tận dụng tải": {
    topic: "Load utilisation", signal: /: (.+?)% tải/, reading: "Loaded legs average {0}% of design payload",
    suggestion: "Group orders on the same route or use smaller vehicles for light loads.",
  },
  "Theo dõi nhiên liệu": {
    topic: "Fuel monitoring", signal: /^Xe (.+?): (.+?) (.+?)\/100 km,.*?\((.+?)\)$/, reading: "Vehicle {0}: {1} {2}/100 km, above the midpoint of its range ({3})",
    suggestion: "Check tyres, maintenance and driving habits, and track fuel issued for each trip.",
  },
  "Điện hóa": {
    topic: "Electrification", signal: /^Xe (\S+) \((.*)\) chạy (.+?) km\/tháng$/, reading: "Vehicle {0} ({1}) travels {2} km per month",
    suggestion: "Try this vehicle in the EV replacement simulator. Obtain quotes for the vehicle and charging equipment, and use an approved grid factor.",
  },
  "Chất lượng dữ liệu": {
    topic: "Data quality", signal: /^(.+?)% phát thải/, reading: "Estimates account for {0}% of emissions",
    suggestion: "Collect fuel issue logs or opening and closing stock records for estimated vehicles to use Tier A.",
  },
};

function englishNumber(text: string) {
  if (!/^-?[\d.]+(?:,\d+)?$/.test(text)) return text;
  return Number(text.replace(/\./g, "").replace(",", ".")).toLocaleString("en-GB", { maximumFractionDigits: 3 });
}

export function improvementText(item: PlanItem, lang: Lang): PlanItem {
  if (lang === "vi") return item;
  const plan = Object.hasOwn(plans, item.topic) ? plans[item.topic] : undefined;
  if (!plan) return { topic: "Improvement opportunity", signal: "See the underlying records for this period", suggestion: "Review the supporting fleet data." };
  const match = item.signal.match(plan.signal);
  const read = (value: string) => value.replace(/^Xe tải nhẹ.*$/, "Light truck").replace(/^Xe tải trung.*$/, "Medium truck").replace(/^Van.*$/, "Van");
  return {
    topic: plan.topic,
    signal: match ? plan.reading.replace(/\{(\d+)\}/g, (_, i: string) => read(englishNumber(match[Number(i) + 1]))) : "See the underlying records for this period",
    suggestion: plan.suggestion,
  };
}

export function scenarioAssumption(value: string, lang: Lang) {
  if (lang === "vi") return value;
  const fleet = value.match(/^(\d+) xe diesel thay bằng xe điện, mỗi xe (.+?) km\/năm$/u);
  if (fleet) return `${fleet[1]} diesel vehicles replaced by electric vehicles, each travelling ${Number(fleet[2]).toLocaleString("en-GB")} km per year.`;
  if (value.startsWith("Diesel ")) return value.replace("xe điện", "electric vehicle");
  const range = value.match(/^Khoảng ±(.+?)%/u);
  if (range) return `Consumption rates for both vehicle types vary by ±${englishNumber(range[1])}%.`;
  return "Manufacturer consumption rates are estimates. The calculation covers operation and excludes vehicle and battery manufacture.";
}
