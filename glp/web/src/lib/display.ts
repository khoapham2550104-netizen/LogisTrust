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

export function exceptionTarget(target: string, lang: Lang) {
  if (lang === "vi") return target;
  return target.replace(/^Chuyến thuê ngoài /, "Subcontracted trip ")
    .replace(/^Chuyến /, "Trip ").replace(/^Xe /, "Vehicle ").replace(/^Vận đơn /, "Waybill ")
    .replace(/^Thuê ngoài /, "Subcontracted ").replace(/^Đồng hồ /, "Meter ").replace(/^Kỳ /, "Period ");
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
    suggestion: "Gather fuel issue slips or opening and closing stock records to replace estimates.",
  },
};

function englishNumber(text: string) {
  if (!/^-?[\d.]+(?:,\d+)?$/.test(text)) return text;
  return Number(text.replace(/\./g, "").replace(",", ".")).toLocaleString("en-GB", { maximumFractionDigits: 3 });
}

export function improvementText(item: PlanItem, lang: Lang): PlanItem {
  if (lang === "vi") {
    if (item.topic === "Chất lượng dữ liệu") return { ...item, suggestion: "Xin phiếu cấp phát nhiên liệu hoặc sổ tồn đầu và cuối kỳ để thay số ước tính bằng số có chứng từ." };
    if (item.topic === "Điện hóa") return { ...item, topic: "Thử đổi sang xe điện", suggestion: "Mở mục Thử xe điện để so sánh. Chuẩn bị báo giá xe và bộ sạc cùng hệ số khí thải điện lưới đã duyệt." };
    return item;
  }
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
