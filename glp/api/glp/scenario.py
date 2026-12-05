"""Fleet Scenario Simulator (mục 3.8, màn hình 14). Thư viện thuần.

ΔE = E_baseline − E_scenario;  Δ% = ΔE / E_baseline × 100
Chỉ tính từ input người dùng nhập (GLP-022); thiếu input bắt buộc thì không chạy. Kết quả là KỊCH BẢN, có khoảng
theo độ bất định của suất tiêu hao, chỉ gồm phát thải vận hành (không gồm vòng đời sản xuất xe).

Kinh tế năng lượng (Round 2 FR6, tuỳ chọn): chi phí năng lượng/năm = km × suất tiêu hao / 100 × đơn giá;
tiết kiệm = diesel − điện; hoàn vốn = CAPEX tăng thêm ÷ tiết kiệm. Tiết kiệm ≤ 0 → không có hoàn vốn hữu hạn (None).
Không tự điền đơn giá: người dùng nhập, máy chủ không đoán giá nhiên liệu/điện."""
from decimal import Decimal

from .emissions import EngineError, ZERO, dec, num

ECON_VERSION = "energy-only-payback-v1"  # đổi công thức = version mới (I7)
ECON_KEYS = ["diesel_price_vnd_per_l", "electricity_price_vnd_per_kwh", "incremental_capex_per_vehicle_vnd"]
ECON_EXCLUSIONS = ["thời gian dừng xe để sạc và ngừng hoạt động", "chi phí bảo dưỡng", "chi phí tài chính (lãi vay, phí)",
                   "giá trị còn lại của xe cũ và xe mới"]
REQUIRED = ["vehicles", "km_per_year", "diesel_l_per_100km", "ev_kwh_per_100km", "diesel_ef", "grid_ef", "capex_per_vehicle_vnd"]


def simulate(inp: dict) -> dict:
    missing = [k for k in REQUIRED if inp.get(k) in (None, "")]
    if missing:
        raise EngineError("missing_inputs", "Thiếu input bắt buộc: " + ", ".join(missing))
    n, km = dec(inp["vehicles"]), dec(inp["km_per_year"])
    l100, k100 = dec(inp["diesel_l_per_100km"]), dec(inp["ev_kwh_per_100km"])
    ef_d, ef_g = dec(inp["diesel_ef"]), dec(inp["grid_ef"])
    unc = dec(inp.get("uncertainty_pct") or 10) / 100
    if min(n, km, l100, k100, ef_d, ef_g) < 0 or n == 0:
        raise EngineError("bad_inputs", "Số xe phải lớn hơn 0 và các giá trị không âm")

    def run(l_factor: Decimal, k_factor: Decimal):
        base = n * km * l100 * l_factor / 100 * ef_d
        scen = n * km * k100 * k_factor / 100 * ef_g
        return base, scen

    base, scen = run(Decimal(1), Decimal(1))
    lo_base, hi_scen = run(1 - unc, 1 + unc)   # trường hợp giảm ít nhất
    hi_base, lo_scen = run(1 + unc, 1 - unc)   # trường hợp giảm nhiều nhất
    delta = base - scen
    capex = n * dec(inp["capex_per_vehicle_vnd"])
    t_per_year = delta / 1000
    out = {
        "label": "KỊCH BẢN — không phải dự báo hay cam kết",
        "baseline_kgco2e_per_year": num(base, 1),
        "scenario_kgco2e_per_year": num(scen, 1),
        "delta_kgco2e_per_year": num(delta, 1),
        "delta_pct": num(delta * 100 / base, 1) if base else None,
        "delta_range_kgco2e": [num(lo_base - hi_scen, 1), num(hi_base - lo_scen, 1)],
        "capex_total_vnd": num(capex, 0),
        "capex_vnd_per_tco2e_year": num(capex / t_per_year, 0) if t_per_year > 0 else None,
        "assumptions": [
            f"{n} xe diesel thay bằng xe điện, mỗi xe {km} km/năm",
            f"Diesel {l100} L/100 km × {ef_d} kgCO2e/L; xe điện {k100} kWh/100 km × {ef_g} kgCO2e/kWh",
            f"Khoảng ±{num(unc * 100, 0)}% trên suất tiêu hao hai loại xe",
            "Suất tiêu hao lấy từ nhà sản xuất là ước tính; chỉ gồm phát thải vận hành, không gồm vòng đời sản xuất xe và pin",
        ],
    }
    out["economics"] = economics(inp, n, km, l100, k100)
    return out


def _payback(capex: Decimal, saving: Decimal) -> str | None:
    return num(capex / saving, 2) if saving > 0 else None


def economics(inp: dict, n: Decimal, km: Decimal, l100: Decimal, k100: Decimal) -> dict | None:
    """Hoàn vốn chỉ tính trên chi phí năng lượng. Không nhập đơn giá nào → None; nhập thiếu → lỗi."""
    given = [k for k in ECON_KEYS if inp.get(k) not in (None, "")]
    if not given:
        return None
    if len(given) < len(ECON_KEYS):
        raise EngineError("missing_inputs", "Thiếu input kinh tế: " + ", ".join(k for k in ECON_KEYS if k not in given))
    p_d, p_e = dec(inp["diesel_price_vnd_per_l"]), dec(inp["electricity_price_vnd_per_kwh"])
    capex = n * dec(inp["incremental_capex_per_vehicle_vnd"])
    prices = [p_e]
    if inp.get("electricity_price_high_vnd_per_kwh") not in (None, ""):
        prices.append(dec(inp["electricity_price_high_vnd_per_kwh"]))
    if min(p_d, capex, *prices) < 0:
        raise EngineError("bad_inputs", "Đơn giá và CAPEX tăng thêm không được âm")
    diesel_cost = n * km * l100 / 100 * p_d
    cases = []
    for p in prices:
        ev_cost = n * km * k100 / 100 * p
        saving = diesel_cost - ev_cost
        cases.append({"electricity_price_vnd_per_kwh": num(p, 0), "electricity_cost_vnd_per_year": num(ev_cost, 0),
                      "energy_saving_vnd_per_year": num(saving, 0), "payback_years": _payback(capex, saving)})
    return {
        "label": "Hoàn vốn chỉ tính chi phí năng lượng — sàng lọc, không phải thẩm định đầu tư hay quyết định tín dụng",
        "method_version": ECON_VERSION,
        "diesel_cost_vnd_per_year": num(diesel_cost, 0),
        "incremental_capex_vnd": num(capex, 0),
        "cases": cases,
        "excludes": ECON_EXCLUSIONS,
        "note": "Tiết kiệm ≤ 0 thì không có thời gian hoàn vốn hữu hạn (payback_years = null).",
    }
