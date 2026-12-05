"""Sinh 4 bộ dữ liệu thử vào Finance/test/. Dữ liệu tổng hợp, không phải dữ liệu thật."""
import csv
import io
import math
import sys
import unicodedata
from pathlib import Path

ROOT = Path(sys.argv[1])
H = {
    "vehicles": ["plate", "vehicle_type", "payload_t", "fuel_type", "year", "ownership", "rate_per_100km"],
    "trips": ["trip_id", "plate", "start_time", "end_time", "distance_km", "distance_source", "leg_no", "is_empty", "origin", "destination"],
    "shipments": ["waybill_id", "trip_id", "cargo_mass", "cargo_mass_unit", "customer", "drop_leg", "cargo_type"],
    "fuel": ["transaction_date", "fuel_type", "quantity", "unit", "invoice_reference", "plate", "depot_id", "kind"],
    "electricity": ["meter_id", "transaction_date", "kwh", "charger_id", "plate"],
    "gps_points": ["device_id", "timestamp", "latitude", "longitude", "plate", "speed_kmh", "odometer_km", "ignition_status"],
    "subcontracted_transport": ["carrier_id", "trip_ref", "service_period", "km", "cargo_mass_t", "carrier_name", "intensity_gco2e_per_tkm", "data_source"],
}


def write(path: Path, header, rows, delim=",", encoding="utf-8"):
    path.parent.mkdir(parents=True, exist_ok=True)
    buf = io.StringIO()
    w = csv.writer(buf, delimiter=delim, lineterminator="\n")
    w.writerow(header)
    w.writerows(rows)
    path.write_bytes(buf.getvalue().encode(encoding))


# ---------------- Bộ 1: hợp lệ, tính được ngay (kỳ 2026-11) ----------------
b1 = ROOT / "bo-1-hop-le"
write(b1 / "01-xe.csv", H["vehicles"], [
    ["51C-111.01", "TRUCK_HEAVY", "15", "DIESEL", "2020", "OWNED", ""],
    ["51C-111.02", "TRUCK_MEDIUM", "8", "DIESEL", "2021", "OWNED", ""],
    ["51D-111.03", "TRUCK_LIGHT", "2.4", "DIESEL", "2022", "LEASED", ""],
    ["51D-111.04", "VAN", "1", "ELECTRIC", "2024", "OWNED", ""],
])
write(b1 / "02-chuyen.csv", H["trips"], [
    ["T1-001", "51C-111.01", "2026-11-03 06:00", "2026-11-03 08:00", "40", "ODO", "1", "0", "TP.HCM", "Thủ Dầu Một"],
    ["T1-001", "51C-111.01", "2026-11-03 08:30", "2026-11-03 10:00", "45", "ODO", "2", "0", "Thủ Dầu Một", "Biên Hòa"],
    ["T1-001", "51C-111.01", "2026-11-03 10:30", "2026-11-03 11:45", "35", "ODO", "3", "1", "Biên Hòa", "TP.HCM"],
    ["T1-002", "51C-111.01", "2026-11-10 05:30", "2026-11-10 08:30", "110", "GPS", "1", "0", "TP.HCM", "Vũng Tàu"],
    ["T1-002", "51C-111.01", "2026-11-10 10:00", "2026-11-10 13:00", "110", "GPS", "2", "1", "Vũng Tàu", "TP.HCM"],
    ["T1-003", "51C-111.02", "2026-11-05 07:00", "2026-11-05 08:30", "60", "ODO", "1", "0", "TP.HCM", "Tân An"],
    ["T1-003", "51C-111.02", "2026-11-05 09:30", "2026-11-05 11:00", "60", "ODO", "2", "1", "Tân An", "TP.HCM"],
    ["T1-004", "51C-111.02", "2026-11-18 06:00", "2026-11-18 08:45", "100", "ODO", "1", "0", "TP.HCM", "Tây Ninh"],
    ["T1-004", "51C-111.02", "2026-11-18 10:00", "2026-11-18 12:45", "100", "ODO", "2", "1", "Tây Ninh", "TP.HCM"],
    ["T1-005", "51D-111.03", "2026-11-07 08:00", "2026-11-07 09:00", "25", "ODO", "1", "0", "Kho Thủ Đức", "Quận 1"],
    ["T1-005", "51D-111.03", "2026-11-07 09:30", "2026-11-07 10:15", "18", "ODO", "2", "0", "Quận 1", "Quận 7"],
    ["T1-005", "51D-111.03", "2026-11-07 10:30", "2026-11-07 11:30", "22", "ODO", "3", "1", "Quận 7", "Kho Thủ Đức"],
    ["T1-006", "51D-111.03", "2026-11-20 07:00", "2026-11-20 08:15", "45", "ODO", "1", "0", "Kho Thủ Đức", "Củ Chi"],
    ["T1-006", "51D-111.03", "2026-11-20 09:00", "2026-11-20 10:15", "45", "ODO", "2", "1", "Củ Chi", "Kho Thủ Đức"],
    ["T1-007", "51D-111.04", "2026-11-12 08:00", "2026-11-12 09:30", "40", "ODO", "1", "0", "Kho Thủ Đức", "Dĩ An"],
    ["T1-007", "51D-111.04", "2026-11-12 10:00", "2026-11-12 11:30", "40", "ODO", "2", "1", "Dĩ An", "Kho Thủ Đức"],
    ["T1-008", "51D-111.04", "2026-11-25 08:00", "2026-11-25 10:00", "60", "ODO", "1", "0", "Kho Thủ Đức", "Nhơn Trạch"],
    ["T1-008", "51D-111.04", "2026-11-25 10:30", "2026-11-25 12:30", "60", "ODO", "2", "1", "Nhơn Trạch", "Kho Thủ Đức"],
])
write(b1 / "03-van-don.csv", H["shipments"], [
    ["VD1-001", "T1-001", "8", "t", "Công ty Khách A", "1", ""],
    ["VD1-002", "T1-001", "5000", "kg", "Công ty Khách B", "2", ""],
    ["VD1-003", "T1-002", "12", "t", "Công ty Khách C", "", ""],
    ["VD1-004", "T1-003", "6", "t", "Công ty Khách A", "", ""],
    ["VD1-005", "T1-004", "7500", "kg", "Công ty Khách D", "", ""],
    ["VD1-006", "T1-005", "1.2", "t", "Cửa hàng E", "1", ""],
    ["VD1-007", "T1-005", "800", "kg", "Cửa hàng F", "2", ""],
    ["VD1-008", "T1-006", "2", "t", "Công ty Khách B", "", ""],
    ["VD1-009", "T1-007", "600", "kg", "Cửa hàng G", "", ""],
    ["VD1-010", "T1-008", "0.5", "t", "Cửa hàng H", "", ""],
])
write(b1 / "04-nhien-lieu.csv", H["fuel"], [  # cấp phát đo theo xe (Tier A); suất tiêu hao nằm trong dải hợp lý
    ["2026-11-03", "DIESEL", "40", "L", "CP1-001", "51C-111.01", "", "CONSUMPTION"],
    ["2026-11-10", "DIESEL", "69", "L", "CP1-002", "51C-111.01", "", "CONSUMPTION"],
    ["2026-11-05", "DIESEL", "26", "L", "CP1-003", "51C-111.02", "", "CONSUMPTION"],
    ["2026-11-18", "DIESEL", "44", "L", "CP1-004", "51C-111.02", "", "CONSUMPTION"],
    ["2026-11-07", "DIESEL", "9", "L", "CP1-005", "51D-111.03", "", "CONSUMPTION"],
    ["2026-11-20", "DIESEL", "13", "L", "CP1-006", "51D-111.03", "", "CONSUMPTION"],
])
write(b1 / "05-dien-sac.csv", H["electricity"], [
    ["M-01", "2026-11-12", "18", "CH-01", "51D-111.04"],
    ["M-01", "2026-11-25", "26", "CH-01", "51D-111.04"],
])
write(b1 / "06-thue-ngoai.csv", H["subcontracted_transport"], [
    ["NT-01", "TN1-001", "2026-11", "320", "8", "Vận tải Đối tác A", "95", "CARRIER"],
])

# ---------------- Bộ 2: lỗi theo dòng + trùng (kỳ 2026-11) ----------------
b2 = ROOT / "bo-2-loi-dong"
write(b2 / "01-xe.csv", H["vehicles"], [
    ["61C-222.01", "TRUCK_MEDIUM", "9", "DIESEL", "2019", "OWNED", ""],         # hợp lệ
    ["61C-222.02", "TRUCK_HEAVY", "18", "DIESEL", "2020", "OWNED", "34"],       # hợp lệ, có suất tiêu hao (Tier B)
    ["61c-222.01 ", "TRUCK_MEDIUM", "9", "DIESEL", "2019", "OWNED", ""],       # trùng biển số (viết thường, thừa dấu cách) → duplicate_plate
    ["61C-222.03", "XE_BUS", "5", "DIESEL", "2018", "OWNED", ""],              # unknown_vehicle_type
    ["61C-222.04", "TRUCK_LIGHT", "2", "LPG", "2018", "OWNED", ""],            # unknown_fuel_type
    ["61C-222.05", "TRUCK_LIGHT", "0", "DIESEL", "2018", "OWNED", ""],         # payload_t = 0 → out_of_range
    ["61C-222.06", "TRUCK_HEAVY", "1.500,5", "DIESEL", "2018", "OWNED", ""],   # vừa chấm vừa phẩy → ambiguous_number
    ["", "VAN", "1", "DIESEL", "2018", "OWNED", ""],                           # thiếu biển số → required
])
write(b2 / "02-chuyen.csv", H["trips"], [
    ["T2-001", "61C-222.01", "2026-11-04 07:00", "2026-11-04 10:00", "150", "ODO", "1", "0", "TP.HCM", "Bảo Lộc"],   # hợp lệ
    ["T2-001", "61C-222.01", "2026-11-04 12:00", "2026-11-04 15:00", "150", "ODO", "2", "1", "Bảo Lộc", "TP.HCM"],   # hợp lệ
    ["T2-001", "61C-222.01", "2026-11-04 12:00", "2026-11-04 15:00", "150", "ODO", "2", "1", "Bảo Lộc", "TP.HCM"],   # trùng leg → duplicate_leg
    ["T2-002", "61C-999.99", "2026-11-06 07:00", "2026-11-06 09:00", "80", "ODO", "1", "0", "TP.HCM", "Mỹ Tho"],     # xe chưa có → unknown_vehicle
    ["T2-003", "61C-222.02", "2026-11-08 10:00", "2026-11-08 08:00", "120", "ODO", "1", "0", "TP.HCM", "Cần Thơ"],   # end_before_start
    ["T2-004", "61C-222.02", "2026-11-09 07:00", "2026-11-09 11:00", "160", "UOC_LUONG", "1", "0", "TP.HCM", "Cần Thơ"],  # bad_distance_source
    ["T2-005", "61C-222.02", "2026-11-11 07:00", "2026-11-11 11:00", "0", "ODO", "1", "0", "TP.HCM", "Cần Thơ"],      # distance_km = 0 → out_of_range
    ["T2-006", "61C-222.02", "31/13/2026 07:00", "2026-11-12 11:00", "170", "ODO", "1", "0", "TP.HCM", "Cần Thơ"],   # bad_datetime
    ["T2-007", "61C-222.02", "2026-11-14 06:00", "2026-11-14 10:00", "170", "GPS", "1", "0", "TP.HCM", "Cần Thơ"],   # hợp lệ
    ["T2-007", "61C-222.02", "2026-11-14 13:00", "2026-11-14 17:00", "170", "GPS", "2", "1", "Cần Thơ", "TP.HCM"],   # hợp lệ
])
write(b2 / "03-van-don.csv", H["shipments"], [
    ["VD2-001", "T2-001", "7", "t", "Công ty Khách A", "", ""],          # hợp lệ
    ["VD2-001", "T2-001", "7", "t", "Công ty Khách A", "", ""],          # trùng vận đơn → duplicate_waybill
    ["VD2-002", "T2-001", "50", "bao", "Công ty Khách A", "", ""],       # đơn vị chưa ánh xạ → unmapped_unit
    ["VD2-003", "T2-999", "3", "t", "Công ty Khách B", "", ""],          # chuyến chưa có → unknown_trip
    ["VD2-004", "T2-007", "abc", "t", "Công ty Khách C", "", ""],        # not_a_number
    ["VD2-005", "T2-007", "14500", "kg", "Công ty Khách C", "", ""],     # hợp lệ
])
write(b2 / "04-nhien-lieu.csv", H["fuel"], [
    ["2026-11-04", "DIESEL", "68", "L", "CP2-001", "61C-222.01", "", "CONSUMPTION"],   # hợp lệ
    ["2026-11-14", "DIESEL", "-20", "L", "CP2-002", "61C-222.02", "", "CONSUMPTION"],  # số âm → out_of_range
    ["2026-11-15", "DIESEL", "30", "gallon", "CP2-003", "61C-222.02", "", "CONSUMPTION"],  # unmapped_unit
    ["2026-11-15", "LPG", "30", "L", "CP2-004", "61C-222.02", "", "CONSUMPTION"],       # unknown_fuel_type
    ["2026-11-16", "DIESEL", "500", "L", "HD2-100", "", "", "PURCHASE"],              # thiếu cả plate và depot_id → required
    ["2026-11-16", "DIESEL", "500", "L", "HD2-101", "", "KHO-SG", "PURCHASE"],        # hợp lệ (mua về kho)
    ["2026-11-17", "DIESEL", "500", "L", "HD2-101", "", "KHO-SG", "PURCHASE"],        # trùng hóa đơn → duplicate_invoice
    ["2026-11-18", "DIESEL", "40", "L", "CP2-005", "61C-222.02", "", "REFUND"],       # bad_kind
])
write(b2 / "05-dien-sac.csv", H["electricity"], [
    ["M-02", "2026-11-05", "35", "CH-02", ""],              # hợp lệ (chưa gắn xe)
    ["M-02", "2026-11-05", "35", "CH-02", ""],              # trùng dòng → duplicate_row
    ["M-02", "2026-11-06", "40", "CH-02", "61C-888.88"],    # unknown_vehicle
    ["M-02", "2026-11-07", "ba mươi", "CH-02", ""],         # not_a_number
])

# ---------------- Bộ 3: lỗi cấp tệp + định dạng thay thế ----------------
b3 = ROOT / "bo-3-loi-tep"
write(b3 / "01-xe-thieu-cot.csv", ["plate", "vehicle_type", "year"], [["43C-333.01", "TRUCK_LIGHT", "2020"]])
(b3 / "02-xe-sai-dinh-dang.txt").write_text("plate,vehicle_type,payload_t,fuel_type\n43C-333.02,VAN,1,DIESEL\n", encoding="utf-8")
(b3 / "03-xe-rong.csv").write_bytes(b"")
text = "plate,vehicle_type,payload_t,fuel_type,ghi_chu\n43C-333.03,VAN,1,DIESEL,Xe giao hàng nội thành Đà Nẵng\n"
(b3 / "04-xe-ma-hoa-windows-1258.csv").write_bytes(unicodedata.normalize("NFD", text).encode("cp1258", errors="replace"))
(b3 / "05-xe-gia-xlsx.xlsx").write_text("plate,vehicle_type,payload_t,fuel_type\n43C-333.04,VAN,1,DIESEL\n", encoding="utf-8")
write(b3 / "06-chuyen-nhap-truoc-xe.csv", H["trips"], [
    ["T3-001", "43C-333.10", "2026-11-02 07:00", "2026-11-02 09:00", "90", "ODO", "1", "0", "Đà Nẵng", "Hội An"],
    ["T3-001", "43C-333.10", "2026-11-02 10:00", "2026-11-02 12:00", "90", "ODO", "2", "1", "Hội An", "Đà Nẵng"],
])
write(b3 / "07-xe-dau-cham-phay.csv", H["vehicles"], [
    ["43C-333.10", "TRUCK_LIGHT", "2,5", "DIESEL", "2021", "OWNED", ""],
    ["43C-333.11", "VAN", "1", "DIESEL", "2022", "OWNED", "11,5"],
], delim=";")
from openpyxl import Workbook  # noqa: E402

wb = Workbook()
ws = wb.active
ws.title = "vehicles"
ws.append(H["vehicles"])
ws.append(["43C-333.12", "TRUCK_MEDIUM", 7, "DIESEL", 2020, "OWNED", None])
ws.append(["43C-333.13", "TRUCK_HEAVY", 16, "DIESEL", 2019, "OWNED", 33])
wb.save(b3 / "08-xe-hop-le.xlsx")

# ---------------- Bộ 4: ngoại lệ chất lượng chặn tính toán (kỳ 2026-10) ----------------
b4 = ROOT / "bo-4-ngoai-le-chat-luong"
write(b4 / "01-xe.csv", H["vehicles"], [
    ["29C-444.01", "TRUCK_HEAVY", "15", "DIESEL", "2018", "OWNED", ""],   # tiêu hao 55 L/100 km → RATE_OUT_OF_BAND
    ["29C-444.02", "TRUCK_MEDIUM", "8", "DIESEL", "2019", "OWNED", ""],   # không có nhiên liệu → NO_ACTIVITY
    ["29C-444.03", "TRUCK_MEDIUM", "8", "DIESEL", "2020", "OWNED", ""],   # tồn cuối > tồn đầu + mua → NEGATIVE_STOCK
    ["29D-444.04", "TRUCK_LIGHT", "2.5", "DIESEL", "2022", "OWNED", "13"],  # Tier B, km theo bản đồ → ROUTE_ESTIMATE
    ["29C-444.05", "TRUCK_HEAVY", "15", "DIESEL", "2021", "OWNED", ""],   # leg không hàng, hàng hóa chất, GPS lệch
])
write(b4 / "02-chuyen.csv", H["trips"], [
    ["T4-001", "29C-444.01", "2026-10-05 06:00", "2026-10-05 08:30", "100", "ODO", "1", "0", "Hà Nội", "Hải Phòng"],
    ["T4-001", "29C-444.01", "2026-10-05 10:00", "2026-10-05 12:30", "100", "ODO", "2", "1", "Hải Phòng", "Hà Nội"],
    ["T4-002", "29C-444.02", "2026-10-07 07:00", "2026-10-07 09:00", "90", "ODO", "1", "0", "Hà Nội", "Nam Định"],
    ["T4-002", "29C-444.02", "2026-10-07 10:00", "2026-10-07 12:00", "90", "ODO", "2", "1", "Nam Định", "Hà Nội"],
    ["T4-003", "29C-444.03", "2026-10-09 07:00", "2026-10-09 08:30", "60", "ODO", "1", "0", "Hà Nội", "Bắc Ninh"],
    ["T4-003", "29C-444.03", "2026-10-09 09:30", "2026-10-09 11:00", "60", "ODO", "2", "1", "Bắc Ninh", "Hà Nội"],
    ["T4-004", "29D-444.04", "2026-10-11 08:00", "2026-10-11 09:30", "55", "MAP", "1", "0", "Hà Nội", "Hưng Yên"],
    ["T4-004", "29D-444.04", "2026-10-11 10:00", "2026-10-11 11:30", "55", "MAP", "2", "1", "Hưng Yên", "Hà Nội"],
    ["T4-005", "29C-444.05", "2026-10-15 06:00", "2026-10-15 09:00", "150", "ODO", "1", "0", "Hà Nội", "Thái Nguyên"],
    ["T4-005", "29C-444.05", "2026-10-15 11:00", "2026-10-15 14:00", "150", "ODO", "2", "0", "Thái Nguyên", "Hà Nội"],  # quên đánh dấu rỗng → MASS_MISSING
])
write(b4 / "03-van-don.csv", H["shipments"], [
    ["VD4-001", "T4-001", "10", "t", "Công ty Khách HP", "", ""],
    ["VD4-002", "T4-002", "6", "t", "Công ty Khách ND", "", ""],
    ["VD4-003", "T4-003", "5", "t", "Công ty Khách BN", "", ""],
    ["VD4-004", "T4-004", "1.5", "t", "Công ty Khách HY", "", ""],
    ["VD4-005", "T4-005", "9", "t", "Công ty Hóa chất TN", "1", "Hóa chất công nghiệp"],  # SPECIAL_CARGO
])
write(b4 / "04-nhien-lieu.csv", H["fuel"], [
    ["2026-10-05", "DIESEL", "110", "L", "CP4-001", "29C-444.01", "", "CONSUMPTION"],   # 110 L / 200 km = 55 L/100 km
    ["2026-10-01", "DIESEL", "100", "L", "TON4-01", "29C-444.03", "", "STOCK_OPEN"],
    ["2026-10-09", "DIESEL", "200", "L", "HD4-001", "29C-444.03", "", "PURCHASE"],
    ["2026-10-31", "DIESEL", "400", "L", "TON4-02", "29C-444.03", "", "STOCK_CLOSE"],   # 100 + 200 − 400 < 0
    ["2026-10-15", "DIESEL", "96", "L", "CP4-002", "29C-444.05", "", "CONSUMPTION"],
    ["2026-10-20", "DIESEL", "1000", "L", "HD4-002", "", "KHO-HN", "PURCHASE"],        # mua về kho → UNASSIGNED_FUEL
])
write(b4 / "05-dien-sac.csv", H["electricity"], [
    ["M-HN", "2026-10-21", "250", "CH-HN-1", ""],   # sạc ở kho, chưa gắn xe → UNASSIGNED_ELECTRICITY
])


def gps_track():
    """Xe 29C-444.05: ~ 40 km GPS so với 300 km khai báo (lệch > 15%), có 1 điểm nhảy vô lý, 1 điểm trùng, 1 điểm 0,0."""
    rows = []
    lat, lon = 21.0285, 105.8542
    for i in range(9):  # mỗi 15 phút đi ~5 km về phía bắc
        ts = f"2026-10-15 {6 + (i * 15) // 60:02d}:{(i * 15) % 60:02d}:00"
        rows.append(["GPS-445", ts, f"{lat + i * 0.045:.4f}", f"{lon:.4f}", "29C-444.05" if i == 0 else "", "20", "", "ON"])
    rows.insert(5, ["GPS-445", "2026-10-15 07:05:00", "16.0544", "108.2022", "", "0", "", "ON"])  # nhảy sang Đà Nẵng trong 5 phút
    rows.append(rows[-1][:])                                                                   # điểm trùng → duplicate_point
    rows.append(["GPS-445", "2026-10-15 08:30:00", "0", "0", "", "0", "", "OFF"])              # null_island
    return rows


write(b4 / "06-gps.csv", H["gps_points"], gps_track())
write(b4 / "07-thue-ngoai.csv", H["subcontracted_transport"], [
    ["NT-HN", "TN4-001", "2026-10", "400", "12", "Vận tải Đối tác Bắc", "", ""],   # thiếu cường độ → SUBCON_NO_INTENSITY
])
print("ok", ROOT)
