import type { Lang, LocalizedText } from "./i18n";

export const plain = (lang: Lang, pair: LocalizedText) => pair[lang === "vi" ? 0 : 1];

export const documents = {
  vehicles: {
    name: ["Danh sách xe", "Fleet list"],
    notes: ["Lấy từ danh sách xe của doanh nghiệp. Tải trọng thiết kế là mức xe được phép chở, khác với khối lượng hàng của từng chuyến.", "Use your company’s vehicle list. Design payload is the vehicle’s rated load capacity, separate from the actual cargo on a trip."],
    format: ["Loại xe: VAN, TRUCK_LIGHT, TRUCK_MEDIUM, TRUCK_HEAVY hoặc TRACTOR. Nhiên liệu: DIESEL, ELECTRIC hoặc GASOLINE. Mức tiêu hao tính bằng lít hoặc kWh trên 100 km, để trống nếu chưa xác thực.", "Vehicle type: VAN, TRUCK_LIGHT, TRUCK_MEDIUM, TRUCK_HEAVY or TRACTOR. Fuel: DIESEL, ELECTRIC or GASOLINE. Use litres or kWh per 100 km for the verified rate. Leave it blank if unverified."],
  },
  trips: {
    name: ["Nhật ký chuyến đi", "Trip log"],
    notes: ["Ghi mỗi chặng một dòng. Nếu chuyến có nhiều điểm giao, giữ cùng mã chuyến và đánh số chặng theo thứ tự.", "Use one row for each leg. For multi-stop trips, keep the same trip ID and number each leg in order."],
    format: ["Nguồn quãng đường: GPS, ODO (đồng hồ xe), MAP (ước tính theo bản đồ) hoặc MANUAL (nhập tay). Đánh dấu chặng không hàng bằng 1. Dùng giờ Việt Nam, theo dạng YYYY-MM-DD HH:MM.", "Distance source: GPS, ODO (odometer), MAP (map estimate) or MANUAL. Use 1 for an empty leg. Enter dates and times in Vietnam time as YYYY-MM-DD HH:MM."],
  },
  shipments: {
    name: ["Vận đơn và khối lượng hàng", "Waybills and cargo weights"],
    notes: ["Lấy khối lượng hàng thực tế trên vận đơn. Ghi mã chuyến để nối vận đơn với chuyến đi tương ứng.", "Use actual cargo weight from the waybill. Enter the trip ID to link the waybill to the right trip."],
    format: ["Đơn vị khối lượng nhận t hoặc kg. Nếu bỏ trống chặng giao, hệ thống ghi nhận giao ở chặng cuối. Ghi loại hàng nếu là hàng đặc thù.", "Weight units are t and kg. A blank drop-off leg means delivery at the final leg. Enter the cargo type for special cargo."],
  },
  fuel: {
    name: ["Sổ nhiên liệu", "Fuel records"],
    notes: ["Chuẩn bị phiếu cấp phát hoặc số nhiên liệu đã dùng theo xe. Nếu đối soát theo tồn kho, cần số tồn đầu kỳ, lượng mua và số tồn cuối kỳ. Hóa đơn mua riêng lẻ chưa cho biết lượng đã dùng.", "Prepare fuel issue or consumption records by vehicle. For stock reconciliation, gather opening stock, purchases and closing stock. A purchase invoice alone does not show consumption."],
    format: ["Điền biển số xe hoặc mã kho. Đơn vị là L. Loại ghi nhận: CONSUMPTION (đã dùng/cấp phát), PURCHASE (mua, mặc định), STOCK_OPEN (tồn đầu) hoặc STOCK_CLOSE (tồn cuối).", "Enter a vehicle plate or depot ID. Use L as the unit. Record type: CONSUMPTION, PURCHASE (default), STOCK_OPEN or STOCK_CLOSE."],
  },
  electricity: {
    name: ["Sổ điện sạc", "Charging records"],
    notes: ["Lấy số điện từ đồng hồ hoặc trạm sạc. Điền biển số nếu đo được theo xe. Điện chưa gắn xe được ghi ở cấp kho và không chia đều cho các xe.", "Use readings from the meter or charging station. Add a plate when charging is measured per vehicle. Unassigned electricity stays at depot level."],
    format: ["Số điện tính bằng kWh. Nếu có, dùng đúng biển số đã khai trong danh sách xe.", "Enter energy in kWh. Where available, use the plate as written in the fleet list."],
  },
  gps_points: {
    name: ["Dữ liệu hành trình GPS", "GPS journey records"],
    notes: ["Xuất từ hệ thống giám sát hành trình để đối chiếu quãng đường đã khai. Hồ sơ này chỉ cần khi doanh nghiệp có dữ liệu GPS để đối chiếu.", "Export records from the tracking system to check declared distances. Provide this only when you have GPS data for comparison."],
    format: ["Dùng giờ Việt Nam. Điền biển số ở dòng đầu của thiết bị mới. Hệ thống bỏ điểm trùng và đoạn có tốc độ suy ra trên 150 km/h.", "Use Vietnam time. Add the vehicle plate on the first row for a new device. Duplicate points and segments inferred to exceed 150 km/h are excluded."],
  },
  subcontracted_transport: {
    name: ["Hồ sơ vận chuyển thuê ngoài", "Subcontracted transport records"],
    notes: ["Chỉ nộp khi có chuyến thuê ngoài. Nếu nhà vận tải chưa gửi số phát thải trên mỗi tấn hàng đi 1 km, báo cáo vẫn ghi nhận khối lượng và quãng đường thuê ngoài. Phần này được báo cáo riêng với đội xe tự vận hành.", "Provide this for subcontracted trips. If the carrier has not supplied emissions per tonne-kilometre, the report can still record the subcontracted weight and distance. These trips are reported separately from your own fleet."],
    format: ["Kỳ vận chuyển theo dạng YYYY-MM, ví dụ 2026-10. Nếu dùng số phát thải do nhà vận tải cung cấp, ghi nguồn CARRIER. Khi chưa có số liệu, có thể để trống.", "Use YYYY-MM for the service period, for example 2026-10. Use CARRIER for emission data supplied by the carrier. Leave the figure blank when unavailable."],
  },
} as const satisfies Record<string, { name: LocalizedText; notes: LocalizedText; format: LocalizedText }>;

export type DocumentKind = keyof typeof documents;
export const documentOrder: readonly DocumentKind[] = ["vehicles", "trips", "shipments", "fuel", "electricity", "gps_points", "subcontracted_transport"];

export function documentName(kind: string, lang: Lang) {
  if (Object.hasOwn(documents, kind)) return plain(lang, documents[kind as DocumentKind].name);
  return plain(lang, ["Hồ sơ đã tải", "Uploaded record"]);
}

const fields: Readonly<Record<string, LocalizedText>> = {
  plate: ["Biển số xe", "Vehicle plate"], vehicle_type: ["Loại xe", "Vehicle type"],
  payload_t: ["Tải trọng thiết kế (tấn)", "Rated payload (tonnes)"], fuel_type: ["Loại nhiên liệu", "Fuel type"],
  year: ["Năm sản xuất", "Year built"], ownership: ["Sở hữu hoặc thuê", "Owned or leased"],
  rate_per_100km: ["Mức tiêu hao đã xác thực trên 100 km", "Verified consumption per 100 km"],
  trip_id: ["Mã chuyến", "Trip ID"], start_time: ["Giờ bắt đầu", "Start time"], end_time: ["Giờ kết thúc", "End time"],
  distance_km: ["Quãng đường (km)", "Distance (km)"], distance_source: ["Cách xác định quãng đường", "Distance source"],
  leg_no: ["Số thứ tự chặng", "Leg number"], is_empty: ["Chặng chạy không hàng", "Empty leg"],
  origin: ["Điểm đi", "Origin"], destination: ["Điểm đến", "Destination"],
  waybill_id: ["Số vận đơn", "Waybill number"], cargo_mass: ["Khối lượng hàng thực tế", "Actual cargo weight"],
  cargo_mass_unit: ["Đơn vị khối lượng hàng", "Cargo weight unit"], customer: ["Tên khách hàng", "Customer name"],
  drop_leg: ["Chặng giao hàng", "Delivery leg"], cargo_type: ["Loại hàng", "Cargo type"],
  transaction_date: ["Ngày ghi nhận", "Record date"], quantity: ["Lượng nhiên liệu", "Fuel quantity"],
  unit: ["Đơn vị nhiên liệu", "Fuel unit"], invoice_reference: ["Số hóa đơn hoặc chứng từ", "Invoice or document number"],
  depot_id: ["Mã kho", "Depot ID"], kind: ["Loại ghi nhận nhiên liệu", "Fuel record type"],
  meter_id: ["Mã đồng hồ điện", "Electricity meter ID"], kwh: ["Điện sạc (kWh)", "Charging energy (kWh)"],
  charger_id: ["Mã bộ sạc", "Charger ID"], device_id: ["Mã thiết bị GPS", "GPS device ID"],
  timestamp: ["Thời điểm ghi nhận", "Recorded time"], latitude: ["Vĩ độ", "Latitude"], longitude: ["Kinh độ", "Longitude"],
  speed_kmh: ["Tốc độ (km/h)", "Speed (km/h)"], odometer_km: ["Số km trên đồng hồ xe", "Odometer reading (km)"],
  ignition_status: ["Trạng thái bật hoặc tắt máy", "Ignition status"],
  carrier_id: ["Mã nhà vận tải", "Carrier ID"], trip_ref: ["Mã chuyến thuê ngoài", "Subcontracted trip ID"],
  service_period: ["Tháng vận chuyển", "Service month"], km: ["Quãng đường (km)", "Distance (km)"],
  cargo_mass_t: ["Khối lượng hàng (tấn)", "Cargo weight (tonnes)"], carrier_name: ["Tên nhà vận tải", "Carrier name"],
  intensity_gco2e_per_tkm: ["Phát thải trên mỗi tấn hàng đi 1 km", "Emissions per tonne-kilometre"],
  data_source: ["Nguồn số liệu phát thải", "Emissions source"],
};

export function fieldName(field: string, lang: Lang) {
  return plain(lang, Object.hasOwn(fields, field) ? fields[field] : ["Thông tin theo mẫu", "Information required by the template"]);
}

const importRepairs: Readonly<Record<string, LocalizedText>> = {
  ambiguous_number: ["Dùng một dấu phân cách thập phân, bỏ dấu phân cách hàng nghìn.", "Use one decimal separator and remove thousands separators."],
  not_a_number: ["Điền bằng số.", "Enter a number."],
  out_of_range: ["Giá trị ngoài khoảng cho phép. Đối chiếu lại số liệu trong hồ sơ gốc.", "This value is out of range. Check it against the source record."],
  bad_datetime: ["Điền đúng ngày giờ. Ví dụ: 2026-10-01 07:30.", "Enter a valid date and time, for example 2026-10-01 07:30."],
  required: ["Bổ sung thông tin còn trống rồi tải lại tệp.", "Fill in the missing information, then upload the file again."],
  duplicate_plate: ["Biển số này đã có. Kiểm tra danh sách xe trước khi tải lại.", "This plate is already on the fleet list. Check existing vehicles before uploading again."],
  unknown_vehicle_type: ["Chọn loại xe theo danh mục trong hướng dẫn mẫu.", "Choose a vehicle type listed in the template guide."],
  unknown_fuel_type: ["Chọn loại nhiên liệu theo hướng dẫn mẫu.", "Choose a fuel type listed in the template guide."],
  unknown_vehicle: ["Chưa tìm thấy xe này. Kiểm tra biển số và nhập danh sách xe trước.", "Vehicle not found. Check the plate and import the fleet list first."],
  duplicate_leg: ["Chặng này đã được ghi nhận. Kiểm tra mã chuyến và số thứ tự chặng.", "This leg already exists. Check the trip ID and leg number."],
  end_before_start: ["Giờ kết thúc phải sau giờ bắt đầu.", "The end time must be later than the start time."],
  bad_distance_source: ["Chọn một nguồn quãng đường trong hướng dẫn mẫu.", "Choose a distance source listed in the template guide."],
  duplicate_waybill: ["Vận đơn này đã có. Kiểm tra số vận đơn trước khi tải lại.", "This waybill already exists. Check the waybill number before uploading again."],
  unknown_trip: ["Chưa tìm thấy chuyến này. Kiểm tra mã chuyến và nhập nhật ký chuyến trước.", "Trip not found. Check the trip ID and import the trip log first."],
  unmapped_unit: ["Dùng tấn hoặc kg cho hàng, lít cho nhiên liệu theo hướng dẫn mẫu.", "Use tonnes or kilograms for cargo, and litres for fuel, as shown in the template guide."],
  bad_kind: ["Xác định đây là lượng mua, lượng đã dùng, tồn đầu kỳ hay tồn cuối kỳ.", "Select purchases, consumption, opening stock or closing stock."],
  duplicate_invoice: ["Chứng từ này đã có. Kiểm tra số chứng từ trước khi tải lại.", "This document already exists. Check its reference before uploading again."],
  duplicate_row: ["Dòng này trùng với dữ liệu khác. Giữ lại một dòng đúng.", "This row duplicates another record. Keep one correct copy."],
  null_island: ["Thiết bị chưa có vị trí hợp lệ tại thời điểm này. Kiểm tra lại bản xuất GPS.", "The device had no valid position at this time. Check the GPS export."],
  device_remapped: ["Thiết bị đang gắn với xe khác. Kiểm tra lại xe được gán.", "The device belongs to another vehicle. Check the current vehicle assignment."],
  unknown_device: ["Bổ sung biển số ở dòng đầu tiên của thiết bị này.", "Add the vehicle plate on the device’s first row."],
  duplicate_point: ["Đã có điểm ghi nhận cùng giờ cho thiết bị này.", "This device already has a point at the same time."],
  bad_period: ["Điền tháng theo dạng năm-tháng, ví dụ 2026-10.", "Enter the service month as year-month, for example 2026-10."],
  duplicate_trip: ["Chuyến thuê ngoài này đã có. Kiểm tra nhà vận tải và mã chuyến.", "This subcontracted trip already exists. Check the carrier and trip ID."],
  bad_data_source: ["Chọn nguồn phát thải theo hướng dẫn mẫu hoặc để trống nếu chưa có.", "Use an emissions source listed in the template guide or leave it blank if unknown."],
  no_default_factor: ["Chưa có số mặc định đã duyệt. Dùng số nhà vận tải cung cấp hoặc để trống.", "No approved default figure is available. Use the carrier’s figure or leave it blank."],
  bad_file_type: ["Chọn tệp CSV hoặc XLSX.", "Choose a CSV or XLSX file."],
  bad_encoding: ["Lưu lại tệp CSV với mã hóa UTF-8.", "Save the CSV in UTF-8 encoding."],
  bad_file_signature: ["Lưu lại bảng tính đúng định dạng XLSX.", "Save the spreadsheet in XLSX format."],
  macro_found: ["Xuất bảng tính thành tệp không có macro.", "Export a spreadsheet without macros."],
  malware_found: ["Tệp bị chặn khi kiểm tra an toàn. Dùng bản xuất mới từ hệ thống nguồn.", "The safety check blocked this file. Use a fresh export from the source system."],
  file_too_large: ["Tệp quá lớn. Chia tệp thành các phần nhỏ hơn.", "The file is too large. Split it into smaller files."],
  empty_file: ["Tệp chưa có dữ liệu. Thêm các dòng cần nhập rồi thử lại.", "The file is empty. Add the records and try again."],
};

export function plainImportIssue(issue: { code: string; field?: string; message: string }, lang: Lang) {
  const names = (issue.field ?? "").split(",").map((field) => field.trim()).filter(Boolean);
  const labels = names.map((field) => fieldName(field, lang));
  if (issue.code === "missing_columns") return lang === "vi"
    ? `Tệp còn thiếu cột: ${labels.join(", ")}. Mở hướng dẫn mẫu để đối chiếu.`
    : `Missing columns: ${labels.join(", ")}. Check the template guide.`;
  if (issue.code === "required" && /plate.+depot_id/.test(issue.message)) return plain(lang, ["Điền biển số xe hoặc mã kho cho dòng nhiên liệu này.", "Enter the vehicle plate or depot ID for this fuel record."]);
  const repair = plain(lang, Object.hasOwn(importRepairs, issue.code) ? importRepairs[issue.code] :
    ["Chưa đọc được dữ liệu này. Đối chiếu với tệp mẫu và thử lại.", "This data could not be read. Check it against the template and try again."]);
  return labels.length ? `${labels.join(", ")}: ${repair}` : repair;
}

export const qualityGroups = {
  energy: ["Nhiên liệu và điện", "Fuel and electricity"],
  cargo: ["Khối lượng hàng", "Cargo weight"],
  distance: ["Quãng đường", "Distance"],
  factors: ["Hệ số khí thải", "Emission factors"],
  subcontracting: ["Xe thuê ngoài", "Subcontracted vehicles"],
} as const;

type QualityGroup = keyof typeof qualityGroups;
export type QualityItem = {
  id: number; rule_code: string; rule: string; target: string; message: string;
  status: string; severity: string; actions: string[]; resolution?: string; reason?: string;
};

type QualityCopy = {
  group: QualityGroup; missing?: boolean; title: LocalizedText; detail: LocalizedText; next: LocalizedText;
};

const qualityCopy: Readonly<Record<string, QualityCopy>> = {
  MASS_MISSING: {
    group: "cargo", missing: true,
    title: ["Chưa biết xe chở bao nhiêu hàng", "Cargo weight is missing"],
    detail: ["Chặng này chưa có vận đơn hoặc chưa ghi khối lượng hàng thực tế.", "This leg has no waybill or recorded cargo weight."],
    next: ["Bổ sung vận đơn có khối lượng hàng cho chuyến này. Nếu xe thực sự không chở hàng, chọn xác nhận chặng chạy không hàng.", "Add a waybill with the cargo weight for this trip. If the truck was empty, confirm that the leg carried no cargo."],
  },
  NO_ACTIVITY: {
    group: "energy", missing: true,
    title: ["Thiếu số nhiên liệu hoặc điện đã dùng", "Fuel or electricity consumption is missing"],
    detail: ["Xe đã chạy trong kỳ nhưng chưa có số tiêu thụ đo được hoặc mức tiêu hao đã xác thực.", "The vehicle ran during this period, but measured consumption and a verified consumption rate are missing."],
    next: ["Bổ sung phiếu cấp phát, số điện sạc theo xe hoặc sổ tồn đầu kỳ và cuối kỳ. Nếu phải ước tính, ghi rõ lý do.", "Add issue records, charging by vehicle or opening and closing stock records. If you need to estimate, record the reason."],
  },
  RATE_OUT_OF_BAND: {
    group: "energy",
    title: ["Mức tiêu hao của xe bất thường", "Unusual vehicle consumption"],
    detail: ["Mức tiêu hao tính ra nằm ngoài khoảng dùng để kiểm tra loại xe này.", "Calculated consumption falls outside the range used to check this vehicle type."],
    next: ["Đối chiếu số nhiên liệu hoặc điện đã dùng và số km của xe. Chỉ giữ nguyên số liệu sau khi đã kiểm tra, rồi ghi lý do.", "Check the fuel or electricity used and the kilometres recorded. Keep the value only after checking it, and record the reason."],
  },
  NEGATIVE_STOCK: {
    group: "energy",
    title: ["Số tồn nhiên liệu không khớp", "Fuel stock does not reconcile"],
    detail: ["Lượng tồn cuối kỳ lớn hơn tổng lượng tồn đầu kỳ và lượng mua trong kỳ.", "Closing stock exceeds the sum of opening stock and purchases."],
    next: ["Kiểm tra sổ tồn đầu kỳ, hóa đơn mua và sổ tồn cuối kỳ. Nếu chỉ có số ước tính, ghi rõ lý do.", "Check the opening stock, purchase invoices and closing stock. Record a reason if you need to estimate."],
  },
  MISSING_FACTOR: {
    group: "factors", missing: true,
    title: ["Thiếu hệ số khí thải đã duyệt", "An approved emission factor is missing"],
    detail: ["Chưa có hệ số phù hợp còn hiệu lực trong kỳ đang xem, nên chưa thể tính.", "No suitable factor is valid for this period, so calculations are blocked."],
    next: ["Nhờ người phụ trách hệ số kiểm tra loại nhiên liệu hoặc điện, thời hạn hiệu lực và phạm vi tính.", "Ask the factor administrator to check the fuel or electricity type, validity dates and emissions boundary."],
  },
  SPECIAL_CARGO: {
    group: "cargo",
    title: ["Cần xem lại thông tin hàng đặc thù", "Special cargo needs review"],
    detail: ["Vận đơn khai hàng đặc thù. Phần phát thải vẫn được tính.", "The waybill identifies special cargo. Its emissions are still calculated."],
    next: ["Kiểm tra lại loại hàng trên vận đơn và chuyển cho người phụ trách nếu cần rà soát thêm.", "Check the cargo type on the waybill and refer it to the responsible person if more review is needed."],
  },
  UNASSIGNED_FUEL: {
    group: "energy", missing: true,
    title: ["Nhiên liệu chưa gắn với xe", "Fuel is not linked to a vehicle"],
    detail: ["Lượng nhiên liệu này đang ghi ở cấp kho, chưa được tính vào phát thải theo xe.", "These fuel records are kept at depot level and are excluded from vehicle emissions."],
    next: ["Nếu có phiếu cấp phát theo xe, bổ sung biển số và lượng đã cấp cho từng xe.", "If you have issue records by vehicle, add each plate and its fuel quantity."],
  },
  UNASSIGNED_ELECTRICITY: {
    group: "energy", missing: true,
    title: ["Điện sạc chưa gắn với xe", "Charging is not linked to a vehicle"],
    detail: ["Số điện đang ghi ở cấp kho hoặc trạm sạc, chưa được tính vào phát thải theo xe.", "Charging is recorded at the depot or station and is excluded from vehicle emissions."],
    next: ["Nếu trạm đo được theo xe, bổ sung biển số và số điện của từng xe.", "If the station meters charging by vehicle, add each plate and its charging reading."],
  },
  ROUTE_ESTIMATE: {
    group: "distance",
    title: ["Quãng đường đang dùng số ước tính", "Distance is estimated"],
    detail: ["Quãng đường chưa được xác nhận bằng đồng hồ xe hoặc GPS.", "The distance has not been verified against the odometer or GPS."],
    next: ["Khi có số đo, đối chiếu và cập nhật nhật ký chuyến đi.", "When a measured distance is available, compare and update the trip log."],
  },
  GPS_DISTANCE_GAP: {
    group: "distance",
    title: ["Quãng đường khai báo lệch số GPS", "Declared distance differs from GPS"],
    detail: ["Chênh lệch giữa nhật ký chuyến và số GPS vượt ngưỡng kiểm tra.", "The difference between the trip log and GPS exceeds the review threshold."],
    next: ["Kiểm tra số km trên đồng hồ hoặc dữ liệu GPS. Nếu số khai báo đúng, ghi lý do trước khi xác nhận.", "Check the odometer or GPS readings. If the declared figure is correct, record why before confirming."],
  },
  GPS_SUSPECT: {
    group: "distance",
    title: ["Có đoạn GPS không hợp lý", "Some GPS segments look invalid"],
    detail: ["Một số đoạn bị loại do tốc độ suy ra quá cao hoặc thời gian ghi nhận không theo thứ tự.", "Some segments were excluded because the inferred speed was too high or the timestamps were out of order."],
    next: ["Đối chiếu nhật ký chuyến với bản xuất từ thiết bị nếu cần kiểm tra lại.", "Compare the trip log with the device export if a follow-up check is needed."],
  },
  SUBCON_NO_INTENSITY: {
    group: "subcontracting", missing: true,
    title: ["Chuyến thuê ngoài chưa có số phát thải", "Subcontracted emissions data is missing"],
    detail: ["Nhà vận tải chưa cung cấp số phát thải trên mỗi tấn hàng đi 1 km. Báo cáo chỉ tổng hợp lượng hàng và quãng đường thuê ngoài.", "The carrier has not supplied emissions per tonne-kilometre. The report can only summarise the freight moved and distance for these trips."],
    next: ["Xin số liệu phát thải từ nhà vận tải và bổ sung vào hồ sơ thuê ngoài nếu có.", "Request emissions data from the carrier and add it to the subcontracted records when available."],
  },
};

const unknownQuality: QualityCopy = {
  group: "energy",
  title: ["Cần kiểm tra hồ sơ", "Source records need review"],
  detail: ["Hệ thống phát hiện một chỗ cần xem lại.", "The system flagged a record for review."],
  next: ["Đối chiếu hồ sơ gốc tại dòng bị đánh dấu.", "Check the flagged record against the source documents."],
};

export function qualityIssue(code: string) {
  return Object.hasOwn(qualityCopy, code) ? qualityCopy[code] : unknownQuality;
}

export function qualityLocation(target: string, lang: Lang) {
  const trip = target.match(/^Chuyến (.+?) leg (\d+)(?: \((.+)\))?$/);
  if (trip) {
    const [, ref, leg, plate] = trip;
    return [
      lang === "vi" ? `Chuyến ${ref}, chặng ${leg}` : `Trip ${ref}, leg ${leg}`,
      plate && (lang === "vi" ? `xe ${plate}` : `vehicle ${plate}`),
    ].filter(Boolean).join(" · ");
  }
  const prefixes: [string, LocalizedText][] = [
    ["Xe ", ["Xe ", "Vehicle "]], ["Vận đơn ", ["Vận đơn ", "Waybill "]],
    ["Thuê ngoài ", ["Chuyến thuê ngoài ", "Subcontracted trip "]], ["Depot ", ["Kho ", "Depot "]],
    ["Đồng hồ ", ["Đồng hồ điện ", "Meter "]],
  ];
  const source = target.match(/^Năng lượng (DIESEL|GASOLINE|ELECTRICITY)$/);
  if (source) return plain(lang, energyName(source[1]));
  const prefix = prefixes.find(([name]) => target.startsWith(name));
  return prefix ? plain(lang, prefix[1]) + target.slice(prefix[0].length) : target;
}

function energyName(value: string): LocalizedText {
  if (value === "DIESEL") return ["Dầu diesel", "Diesel"];
  if (value === "GASOLINE") return ["Xăng", "Petrol"];
  return ["Điện", "Electricity"];
}

export function qualityDescription(issue: QualityItem, lang: Lang) {
  const { rule_code: code, message } = issue;
  const number = (value: string) => {
    const n = Number(value);
    return Number.isFinite(n) ? n.toLocaleString(lang === "vi" ? "vi-VN" : "en-GB", { maximumFractionDigits: 6 }) : value;
  };
  if (code === "NO_ACTIVITY") {
    const match = message.match(/^Xe chạy (.+?) km trong kỳ nhưng chưa có lượng (điện|nhiên liệu)/);
    if (match) {
      const [, distance, kind] = match;
      const electricity = kind === "điện";
      return lang === "vi"
        ? `Xe đã chạy ${number(distance)} km trong kỳ nhưng thiếu số ${electricity ? "điện đã dùng" : "nhiên liệu đã dùng"} và chưa có mức tiêu hao đã xác thực.`
        : `The vehicle travelled ${number(distance)} km this period. Its ${electricity ? "electricity" : "fuel"} consumption and a verified rate are missing.`;
    }
  }
  if (code === "RATE_OUT_OF_BAND") {
    const match = message.match(/= (.+?) (L|kWh)\/100 km, ngoài dải (.+?)[–-](.+?) của loại /);
    if (match) {
      const [, rate, unit, low, high] = match;
      const u = unit === "L" ? plain(lang, ["lít", "litres"]) : "kWh";
      return lang === "vi"
        ? `Xe dùng ${number(rate)} ${u} cho mỗi 100 km. Khoảng dùng để kiểm tra loại xe này là ${number(low)}–${number(high)} ${u} cho mỗi 100 km.`
        : `The vehicle used ${number(rate)} ${u} per 100 km. The reference range for this type is ${low}–${high} ${u} per 100 km.`;
    }
  }
  if (code === "GPS_DISTANCE_GAP") {
    const match = message.match(/^Km khai báo trong chuyến (.+?) km, GPS ghi (.+?) km \(lệch (.+?)%, ngưỡng (.+?)%\)/);
    if (match) {
      const [, declared, gps, gap, threshold] = match;
      return lang === "vi"
        ? `Nhật ký ghi ${number(declared)} km, GPS ghi ${number(gps)} km. Hai số lệch ${number(gap)}%, vượt ngưỡng ${number(threshold)}%.`
        : `The log shows ${number(declared)} km and GPS shows ${number(gps)} km. The ${number(gap)}% gap exceeds the ${number(threshold)}% threshold.`;
    }
  }
  return plain(lang, qualityIssue(code).detail);
}
