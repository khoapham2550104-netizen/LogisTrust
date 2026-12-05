# Hướng dẫn nhập dữ liệu (upload) vào LogisTrust, kèm 4 bộ tệp để thử

Tài liệu này dành cho người dùng thử: quản lý đội xe, chuyên viên dữ liệu, hoặc người kiểm thử. Nó gồm hai phần:

- **Phần A** hướng dẫn chuẩn bị tệp và nhập vào ứng dụng.
- **Phần B** mô tả 4 bộ tệp có sẵn trong thư mục này và kết quả mỗi bộ phải cho ra.

Mọi tệp trong thư mục `test/` là **dữ liệu tổng hợp** (bịa ra để thử). Biển số, khách hàng, hóa đơn đều không có thật. Ứng dụng đang dùng hệ số phát thải **TEST**, nên các con số chỉ để minh họa và báo cáo không phát hành được.

---

## Phần A. Cách nhập dữ liệu

### A1. Yêu cầu về tệp

| Mục | Yêu cầu |
|---|---|
| Loại tệp | `.csv` hoặc `.xlsx`. Không nhận `.xls`, `.xlsm` (có macro), `.txt`. |
| Dung lượng | Tối đa 5 MB mỗi tệp (mặc định). |
| Mã hóa CSV | **UTF-8**. Với Excel, chọn *Save As → CSV UTF-8 (Comma delimited)*. CSV lưu theo mã Windows sẽ bị từ chối. |
| Dấu phân cách CSV | Dấu phẩy `,`, chấm phẩy `;` hoặc tab. Hệ thống tự nhận. |
| Dòng đầu tiên | Tên cột, viết đúng như bảng ở mục A4. Không phân biệt hoa/thường, thứ tự cột tùy ý. Cột thừa bị bỏ qua. |
| Số | Dùng **một** dấu thập phân: `2.5` hoặc `2,5`. Không viết `1.500,5` (vừa chấm vừa phẩy) vì không rõ đâu là phần thập phân. Không ghi đơn vị trong ô số. |
| Ngày giờ | `YYYY-MM-DD HH:MM` (ví dụ `2026-11-03 06:00`). Cũng nhận `YYYY-MM-DD`, `DD/MM/YYYY HH:MM`, `DD/MM/YYYY`. Ghi theo **giờ Việt Nam**. |
| Biển số | Viết hoa/thường và dấu cách thừa đều được chuẩn hóa: `51c-111.01 ` = `51C-111.01`. Dấu gạch và dấu chấm được giữ nguyên, nên `51C111.01` là một xe khác. |

### A2. Thứ tự nhập

Tệp sau tham chiếu đến dữ liệu của tệp trước, nên phải nhập theo thứ tự:

1. **Danh mục xe** (`vehicles`). Bắt buộc có trước mọi tệp khác.
2. **Chuyến / leg** (`trips`). Cần xe.
3. **Vận đơn** (`shipments`). Cần chuyến.
4. **Nhiên liệu** (`fuel`). Cần xe hoặc mã kho.
5. **Điện sạc** (`electricity`).
6. **Điểm GPS** (`gps_points`). Tùy chọn, chỉ dùng để đối chiếu km.
7. **Vận chuyển thuê ngoài** (`subcontracted_transport`). Tùy chọn, báo cáo tách riêng.

Nếu nhập chuyến khi chưa có xe, mọi dòng sẽ bị báo lỗi `unknown_vehicle`. Xem ví dụ ở bộ 3.

### A3. Các bước trên giao diện

1. Mở ứng dụng. Muốn bắt đầu từ trạng thái trống thì vào **Cài đặt → Tạo không gian mới**. Dữ liệu cũ không bị xóa, chỉ không còn hiện trên trình duyệt này.
2. Vào menu **Nhập dữ liệu**. Mỗi loại dữ liệu có một thẻ riêng, ghi rõ cột bắt buộc và cột tùy chọn. Bấm **Tải template** để lấy tệp mẫu đúng cột.
3. Bấm **Chọn tệp** trên đúng thẻ, rồi chọn tệp trên máy. Tệp được nhập ngay.
4. Xem kết quả trong bảng **Lịch sử nhập**:
   - **Dòng** là số dòng dữ liệu đọc được. **Ghi** là số dòng đã lưu. **Lỗi** là số dòng bị từ chối.
   - Bấm **Tải báo lỗi** để lấy tệp CSV liệt kê lỗi, gồm số dòng, tên cột, mã lỗi và nội dung. Số dòng tính cả dòng tiêu đề: dòng dữ liệu đầu tiên là dòng 2.
5. Sửa các dòng lỗi rồi nhập lại. Có hai cách:
   - Tạo một tệp mới chỉ gồm các dòng đã sửa, rồi nhập tệp đó. Các dòng đã lưu trước đó không bị ghi trùng.
   - Hoặc bấm **Hoàn tác** lần nhập cũ (phải ghi lý do, ít nhất 5 ký tự) rồi nhập lại toàn bộ tệp đã sửa.
6. Nhập lại **đúng tệp cũ**, không sửa gì, thì hệ thống báo "Tệp này đã được nhập trước đó: không ghi trùng" và trả lại kết quả cũ. Muốn nhập lại thật thì phải **Hoàn tác** trước.
7. Nhập xong, vào **Chất lượng dữ liệu**, chọn kỳ (tháng). Xử lý hết các ngoại lệ **Nghiêm trọng** (HIGH): chọn cách xử lý và ghi lý do.
8. Vào **Báo cáo → Tính phát thải**. Sau đó tạo báo cáo và gửi duyệt. Owner có thể chốt Readiness Pack ở trang **Tài trợ xanh**.

Trạng thái một lần nhập:

| Trạng thái | Nghĩa |
|---|---|
| `COMPLETED` | Mọi dòng hợp lệ đều đã lưu. |
| `COMPLETED_WITH_WARNINGS` | Lưu các dòng hợp lệ, bỏ các dòng lỗi. Xem **Tải báo lỗi**. |
| `FAILED` | Cả tệp bị từ chối, không dòng nào được lưu (sai loại tệp, thiếu cột, sai mã hóa…). |
| `REVERTED` | Đã hoàn tác. Bản ghi của lần nhập này đã bị xóa, nhưng tệp gốc và lịch sử vẫn được giữ để truy vết. |

### A4. Cột của từng loại tệp

Cột **in đậm** là bắt buộc.

**Danh mục xe (`vehicles`)**

| Cột | Ý nghĩa | Ví dụ |
|---|---|---|
| **plate** | Biển số | `51C-111.01` |
| **vehicle_type** | `VAN`, `TRUCK_LIGHT` (< 3,5 t), `TRUCK_MEDIUM` (3,5–15 t), `TRUCK_HEAVY` (> 15 t), `TRACTOR` | `TRUCK_HEAVY` |
| **payload_t** | Tải trọng thiết kế (tấn), lớn hơn 0. Không dùng làm khối lượng hàng. | `15` |
| **fuel_type** | `DIESEL`, `ELECTRIC`, `GASOLINE` | `DIESEL` |
| year | Năm sản xuất | `2020` |
| ownership | `OWNED`, `LEASED`… (mặc định `OWNED`) | `OWNED` |
| rate_per_100km | Suất tiêu hao **đã xác thực** (L hoặc kWh / 100 km). Để trống nếu chưa có. | `34` |

**Chuyến / leg (`trips`).** Mỗi dòng là một leg. Chuyến nhiều điểm giao có nhiều dòng cùng `trip_id`, đánh `leg_no` 1, 2, 3…

| Cột | Ý nghĩa | Ví dụ |
|---|---|---|
| **trip_id** | Mã chuyến | `T1-001` |
| **plate** | Xe chạy chuyến (phải có trong danh mục xe) | `51C-111.01` |
| **start_time**, **end_time** | Giờ bắt đầu và kết thúc leg. Giờ kết thúc phải sau giờ bắt đầu. | `2026-11-03 06:00` |
| **distance_km** | Km của leg, lớn hơn 0 | `40` |
| **distance_source** | Nguồn km: `GPS`, `ODO` (công-tơ-mét), `MAP` (ước tính theo bản đồ), `MANUAL` | `ODO` |
| leg_no | Số thứ tự leg (mặc định 1) | `2` |
| is_empty | `1` nếu leg chạy rỗng (không chở hàng) | `1` |
| origin, destination | Điểm đi, điểm đến | `TP.HCM` |

**Vận đơn (`shipments`)**

| Cột | Ý nghĩa | Ví dụ |
|---|---|---|
| **waybill_id** | Mã vận đơn, không trùng | `VD1-001` |
| **trip_id** | Chuyến chở vận đơn này (phải đã nhập) | `T1-001` |
| **cargo_mass** | Khối lượng hàng | `5000` |
| **cargo_mass_unit** | `t` (tấn) hoặc `kg` | `kg` |
| customer | Tên khách hàng | `Công ty Khách A` |
| drop_leg | Giao xong ở leg số mấy (trống = leg cuối) | `1` |
| cargo_type | Ghi nếu là hàng đặc thù (hóa chất, hàng nguy hiểm…) | `Hóa chất` |

**Nhiên liệu (`fuel`).** Mỗi dòng cần `plate` **hoặc** `depot_id`.

| Cột | Ý nghĩa | Ví dụ |
|---|---|---|
| **transaction_date** | Ngày | `2026-11-03` |
| **fuel_type** | `DIESEL` (hoặc `DO`, `dầu DO`), `GASOLINE` (hoặc `xăng`) | `DIESEL` |
| **quantity** | Số lượng, không âm | `40` |
| **unit** | `L` (hoặc `lít`) | `L` |
| **invoice_reference** | Số hóa đơn hoặc phiếu cấp phát | `CP1-001` |
| plate | Xe nhận nhiên liệu | `51C-111.01` |
| depot_id | Kho hoặc bồn, khi chưa gắn được cho xe | `KHO-SG` |
| kind | `PURCHASE` (mua, mặc định), `CONSUMPTION` (cấp phát hoặc tiêu thụ đo được cho xe), `STOCK_OPEN` / `STOCK_CLOSE` (tồn đầu / tồn cuối kỳ) | `CONSUMPTION` |

Hóa đơn mua **không** phải lượng tiêu thụ. Để tính được, mỗi xe cần một trong ba thứ:

- dòng `CONSUMPTION`;
- hoặc đủ bộ tồn đầu + mua + tồn cuối;
- hoặc `rate_per_100km` đã xác thực trong danh mục xe.

**Điện sạc (`electricity`):** **meter_id**, **transaction_date**, **kwh**, **charger_id**, và `plate` nếu đo được theo xe. Không có `plate` thì điện được giữ ở cấp kho, không chia đều cho các xe.

**Điểm GPS (`gps_points`):** **device_id**, **timestamp**, **latitude**, **longitude**, cùng các cột tùy chọn `plate`, `speed_kmh`, `odometer_km`, `ignition_status`.

- Lần đầu một thiết bị xuất hiện phải có `plate` để gán thiết bị cho xe.
- GPS chỉ dùng để đối chiếu với km khai báo, **không** dùng làm km tính phát thải.

**Vận chuyển thuê ngoài (`subcontracted_transport`):** **carrier_id**, **trip_ref**, **service_period** (`YYYY-MM`), **km**, **cargo_mass_t**, cùng các cột tùy chọn `carrier_name`, `intensity_gco2e_per_tkm`, `data_source` (`CARRIER` hoặc `NONE`).

### A5. Lỗi thường gặp và cách sửa

| Mã lỗi | Nghĩa | Cách sửa |
|---|---|---|
| `bad_file_type` | Không phải `.csv` / `.xlsx` | Lưu lại đúng định dạng. |
| `empty_file` | Tệp rỗng | Kiểm tra lại tệp xuất. |
| `bad_encoding` | CSV không phải UTF-8 | Excel: *Save As → CSV UTF-8*. Hoặc gửi bản `.xlsx`. |
| `bad_file_signature` | Đuôi `.xlsx` nhưng nội dung không phải Excel | Mở bằng Excel rồi lưu lại thành `.xlsx`. |
| `macro_found` | Tệp có macro | Lưu thành `.xlsx` thường. |
| `missing_columns` | Thiếu cột bắt buộc. Cả tệp bị từ chối, không lưu dòng nào. | Thêm đủ cột. Dùng **Tải template**. |
| `required` | Ô bắt buộc để trống | Điền giá trị. |
| `not_a_number` / `ambiguous_number` | Không phải số, hoặc vừa có dấu chấm vừa có dấu phẩy | Chỉ ghi số với một dấu thập phân. |
| `out_of_range` | Số âm, hoặc bằng 0 ở chỗ phải lớn hơn 0 | Kiểm tra lại số liệu. |
| `bad_datetime` / `end_before_start` | Sai định dạng ngày giờ, hoặc giờ kết thúc ≤ giờ bắt đầu | Sửa theo `YYYY-MM-DD HH:MM`. |
| `unknown_vehicle` / `unknown_trip` | Tham chiếu xe hoặc chuyến chưa có | Nhập xe/chuyến trước (mục A2), hoặc sửa biển số/mã chuyến. |
| `unknown_vehicle_type` / `unknown_fuel_type` / `bad_distance_source` / `bad_kind` | Giá trị không có trong danh mục | Dùng đúng giá trị ở mục A4. |
| `unmapped_unit` | Đơn vị chưa hỗ trợ (`bao`, `gallon`…) | Đổi sang `t`/`kg` (khối lượng) hoặc `L` (nhiên liệu). |
| `duplicate_plate` / `duplicate_leg` / `duplicate_waybill` / `duplicate_invoice` / `duplicate_row` / `duplicate_point` | Bản ghi đã có, hoặc trùng ngay trong tệp. Hệ thống không ghi đè. | Bỏ dòng trùng. Muốn sửa xe đã có thì vào trang **Đội xe**. |
| `null_island` | Tọa độ GPS 0,0 (thiết bị chưa bắt được vệ tinh) | Bình thường, dòng này tự bị bỏ. |

---

## Phần B. Bốn bộ tệp thử

Mỗi bộ nên nhập vào một **không gian mới, trống** (**Cài đặt → Tạo không gian mới**), theo thứ tự số ở đầu tên tệp. Tên tệp cho biết loại dữ liệu, ví dụ `01-xe.csv` nhập ở thẻ **Danh mục xe**.

| Phần tên tệp | Thẻ nhập |
|---|---|
| `xe` | Danh mục xe |
| `chuyen` | Chuyến / leg |
| `van-don` | Vận đơn |
| `nhien-lieu` | Nhiên liệu |
| `dien-sac` | Điện sạc |
| `gps` | Điểm GPS |
| `thue-ngoai` | Vận chuyển thuê ngoài |

Các kết quả dưới đây đã được kiểm bằng cách nạp thật từng bộ qua API (ngày 2026-12-05).

### Bộ 1 — `bo-1-hop-le/`: dữ liệu sạch, tính được ngay (kỳ 2026-11)

Đội 4 xe ở TP.HCM: 3 xe diesel (nặng, trung, nhẹ) và 1 xe van điện. Dữ liệu có chuyến nhiều điểm giao, leg chạy rỗng, vận đơn ghi bằng kg và bằng tấn, nhiên liệu cấp phát theo xe, điện sạc theo xe, và 1 chuyến thuê ngoài.

| Tệp | Kết quả mong đợi |
|---|---|
| 01-xe.csv | COMPLETED, 4/4 dòng |
| 02-chuyen.csv | COMPLETED, 18/18 |
| 03-van-don.csv | COMPLETED, 10/10 |
| 04-nhien-lieu.csv | COMPLETED, 6/6 |
| 05-dien-sac.csv | COMPLETED, 2/2 |
| 06-thue-ngoai.csv | COMPLETED, 1/1 |

Sau khi nhập:

- Trang **Chất lượng dữ liệu**, kỳ 11/2026, báo **sẵn sàng** (DATA_READY), không có ngoại lệ chặn.
- **Tính phát thải** cho ra khoảng **631,6 kgCO2e**, **3.383,4 tkm** và DQI **100**. Cả 4 xe đều ở cấp A (số liệu đo được).
- Đây là số tính với hệ số TEST.

Dùng bộ này để thử luồng đầy đủ: tính → tạo báo cáo → gửi duyệt → chốt gói ở trang **Tài trợ xanh**. Gói sẽ ghi "Chỉ rà soát nội bộ" vì dùng hệ số TEST.

### Bộ 2 — `bo-2-loi-dong/`: lỗi theo từng dòng và dòng trùng (kỳ 2026-11)

Mỗi tệp trộn dòng đúng với dòng sai. Mỗi dòng sai có chú thích lý do trong script sinh dữ liệu. Mục đích là thử báo lỗi theo dòng và chống ghi trùng.

| Tệp | Kết quả mong đợi | Lỗi cố ý |
|---|---|---|
| 01-xe.csv | COMPLETED_WITH_WARNINGS, ghi 2, lỗi 6 | trùng biển số (`61c-222.01 ` viết thường, thừa dấu cách), loại xe `XE_BUS`, nhiên liệu `LPG`, tải trọng 0, số `1.500,5`, thiếu biển số |
| 02-chuyen.csv | ghi 4, lỗi 6 | leg trùng, xe không có, giờ kết thúc trước giờ bắt đầu, nguồn km `UOC_LUONG`, km = 0, ngày `31/13/2026` |
| 03-van-don.csv | ghi 2, lỗi 4 | vận đơn trùng, đơn vị `bao`, chuyến không có, khối lượng `abc` |
| 04-nhien-lieu.csv | ghi 2, lỗi 6 | số âm, đơn vị `gallon`, nhiên liệu `LPG`, thiếu cả xe và kho, hóa đơn mua trùng, kind `REFUND` |
| 05-dien-sac.csv | ghi 1, lỗi 3 | dòng trùng, xe không có, kWh `ba mươi` |

Những gì nên thử thêm:

- Bấm **Tải báo lỗi** ở từng lần nhập để xem số dòng và mã lỗi.
- Nhập lại `01-xe.csv` lần nữa: hệ thống báo tệp đã nhập, không ghi trùng.
- Phần dữ liệu hợp lệ vẫn tính được: khoảng **550,8 kgCO2e**, DQI **93,7**. Xe `61C-222.02` dùng cấp B (theo suất tiêu hao đã xác thực). Kỳ này có 2 ngoại lệ mức thông tin: nhiên liệu mua về kho và điện sạc chưa gắn xe.

### Bộ 3 — `bo-3-loi-tep/`: lỗi cấp tệp và định dạng thay thế

Nhập các tệp `xe` ở thẻ **Danh mục xe** và tệp `chuyen` ở thẻ **Chuyến / leg**.

| Tệp | Kết quả mong đợi | Bài học |
|---|---|---|
| 01-xe-thieu-cot.csv | FAILED `missing_columns`, 0 dòng được lưu | Thiếu cột thì cả tệp bị từ chối |
| 02-xe-sai-dinh-dang.txt | FAILED `bad_file_type` | Chỉ nhận .csv/.xlsx. Có thể giao diện không cho chọn tệp .txt; thử bằng API nếu cần. |
| 03-xe-rong.csv | FAILED `empty_file` | Tệp 0 byte |
| 04-xe-ma-hoa-windows-1258.csv | FAILED `bad_encoding` | CSV lưu theo mã Windows, không phải UTF-8 |
| 05-xe-gia-xlsx.xlsx | FAILED `bad_file_signature` | Tệp CSV bị đổi đuôi thành .xlsx |
| 06-chuyen-nhap-truoc-xe.csv | COMPLETED_WITH_WARNINGS, ghi 0, lỗi 2 `unknown_vehicle` | Nhập chuyến trước khi có xe |
| 07-xe-dau-cham-phay.csv | COMPLETED, 2/2 | CSV kiểu Excel Việt Nam: chấm phẩy và số thập phân dấu phẩy (`2,5`) vẫn nhận |
| 08-xe-hop-le.xlsx | COMPLETED, 2/2 | Tệp Excel thật |

Bài tập sau cùng:

1. Nhập lại `06-chuyen-nhap-truoc-xe.csv`. Hệ thống trả lại kết quả cũ (0 dòng) vì tệp không đổi.
2. Bấm **Hoàn tác** lần nhập đó, ghi lý do.
3. Nhập lại lần nữa. Lần này kết quả là COMPLETED, 2/2, vì xe `43C-333.10` đã có từ tệp 07.

### Bộ 4 — `bo-4-ngoai-le-chat-luong/`: nhập thành công nhưng dữ liệu có vấn đề (kỳ 2026-10)

Mọi tệp đều nhập được. Riêng `06-gps.csv` có 2 dòng bị bỏ: một điểm trùng và một điểm tọa độ 0,0. Tuy nhiên dữ liệu chứa các vấn đề nghiệp vụ, nên trang **Chất lượng dữ liệu** kỳ 10/2026 báo **cần bổ sung dữ liệu** (NEEDS_DATA), với **4 ngoại lệ Nghiêm trọng** chặn bước tính:

| Ngoại lệ | Nguyên nhân cài sẵn | Cách xử lý để thử |
|---|---|---|
| RATE_OUT_OF_BAND (HIGH) | Xe `29C-444.01` tiêu hao 55 L/100 km, ngoài dải 25–40 của xe tải nặng | Chấp nhận, kèm lý do |
| NO_ACTIVITY (HIGH) | Xe `29C-444.02` có chuyến nhưng không có nhiên liệu | Ước tính (giữa dải), kèm lý do |
| NEGATIVE_STOCK (HIGH) | Xe `29C-444.03`: tồn đầu 100 + mua 200 nhỏ hơn tồn cuối 400 | Ước tính, kèm lý do |
| MASS_MISSING (HIGH) | Chuyến `T4-005` leg 2 không chở hàng nhưng quên ghi `is_empty = 1` | Đánh dấu leg rỗng |
| SPECIAL_CARGO (MEDIUM) | Vận đơn `VD4-005` chở hóa chất | Xem xét |
| GPS_DISTANCE_GAP (MEDIUM) | Km GPS của xe `29C-444.05` lệch hơn 15% so với km khai báo | Xem xét |
| GPS_SUSPECT (INFO) | Một điểm GPS "nhảy" từ Thái Nguyên sang Đà Nẵng trong 5 phút; đã bị loại khỏi km GPS | Không cần |
| ROUTE_ESTIMATE (INFO ×2) | Xe `29D-444.04` khai km theo bản đồ (`MAP`) | Không cần |
| UNASSIGNED_FUEL / UNASSIGNED_ELECTRICITY (INFO) | Mua 1.000 L về kho `KHO-HN`; sạc điện ở kho chưa gắn xe. Hệ thống không chia đều cho các xe. | Không cần |
| SUBCON_NO_INTENSITY (INFO) | Chuyến thuê ngoài không có cường độ phát thải | Không cần |

Cách thử:

1. Bấm **Tính phát thải** ngay. Kết quả phải bị chặn, báo còn ngoại lệ mở (`blockers_open`).
2. Xử lý 4 ngoại lệ Nghiêm trọng. Mỗi ngoại lệ cần lý do ít nhất 5 ký tự; thử ghi lý do ngắn hơn để thấy bị từ chối.
3. Kỳ chuyển sang **sẵn sàng**. Tính lại sẽ được khoảng **863,4 kgCO2e** và DQI **63,7**.
   - Mức 60–79 nghĩa là báo cáo phát hành kèm cảnh báo.
   - Khoảng 23% phát thải là **ước tính** (2 xe cấp EST).

---

## Sinh lại dữ liệu

Các tệp được tạo bằng script `sinh-du-lieu.py` trong thư mục này. Để tạo lại, chạy từ thư mục gốc của repo:

```bash
glp/api/.venv/bin/python test/sinh-du-lieu.py "$PWD/test"
```

Thư mục này **không** phải bộ test tự động. Test tự động của backend nằm ở `glp/api/tests/`.
