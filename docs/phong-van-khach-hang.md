# Bộ câu hỏi phỏng vấn khách hàng — trả lời, phản biện và khoảng trống của app

> **Đọc trước:** câu trả lời thật chỉ có được sau khi phỏng vấn. Repo và đặc tả không chứa dữ liệu phỏng vấn nào, nên file này **không trả lời thay** chủ xe, chủ hàng, ngân hàng hay nhà cung cấp GPS. Với mỗi câu hỏi, file ghi các mục sau:
>
> - **Đặc tả/app đang giả định:** điều dự án đang tin, kèm nguồn (mục trong đặc tả v1.1 hoặc file code). Phỏng vấn để kiểm chứng điều này.
> - **Phản biện:** câu hỏi có vấn đề gì về cách hỏi.
> - **Hỏi lại thế nào:** phiên bản đề xuất.
> - **Nghe thấy gì thì sao:** câu trả lời nào xác nhận hoặc bác bỏ giả định.
> - **App thiếu gì:** khoảng trống của app liên quan tới câu hỏi, kèm mã task trong `docs/PLAN.md`.
>
> Ký hiệu `⚠ VERIFY`: thông tin bên ngoài repo, chưa kiểm chứng. Không dùng làm luận điểm bán hàng khi chưa kiểm.

---

## 1. Nhận xét chung về bộ câu hỏi

**Điểm tốt**
- Bộ câu hỏi nhắm đúng ba giả thuyết thương mại mà đặc tả tự nhận là chưa chứng minh (§1.4):
  - ai là người trả tiền
  - giá
  - chỉ số pilot
- Bộ câu hỏi cũng nhắm đúng điểm chặn kỹ thuật lớn nhất là API GPS (gate L3, §3.5).
- Câu Chủ xe (2) và Chủ hàng (2) hỏi về **hành vi đã xảy ra**, loại câu hỏi đáng tin nhất.

**Vấn đề cần sửa trước khi đi phỏng vấn**

| # | Vấn đề | Câu bị ảnh hưởng | Vì sao nguy hiểm |
|---|---|---|---|
| P1 | Hỏi về tương lai ("có dùng không") | Chủ xe (5) | Người được hỏi thường trả lời "có" cho lịch sự, nên câu trả lời không dự báo được hành vi mua |
| P2 | Gộp hai câu hỏi làm một | Chủ xe (1), (4) | Người trả lời chỉ trả lời một nửa, phần còn lại bị mất |
| P3 | Câu có/không mang tính dẫn dắt | Chủ hàng (3), Ngân hàng (3) | Chỉ thu được "có" hoặc "tùy", không biết **điều kiện** để họ đồng ý |
| P4 | Từ ngữ sai định vị sản phẩm: "hồ sơ vay xanh **tự động**" | Chủ xe (5) | Đặc tả §1.1 cấm diễn giải Readiness Pack thành hồ sơ vay hay phê duyệt vay; quy tắc câu chữ I12 và gate L6 cấm "đủ điều kiện vay". Hỏi như vậy tạo kỳ vọng sai và rủi ro pháp lý. |
| P5 | Thiếu câu hỏi về **độ sẵn có của dữ liệu chi tiết** | Chủ xe | Đây là rủi ro lớn nhất của app. Nếu nhà xe không có sổ cấp phát nhiên liệu theo xe và không ghi khối lượng hàng theo vận đơn, app sẽ ra nhiều ngoại lệ, phần lớn số liệu thành ƯỚC TÍNH và DQI thấp. |
| P6 | Thiếu nhóm đối tượng | – | 3PL/forwarder (đặc tả §1.4 nêu là người trả tiền tiềm năng), người nhập liệu/kế toán nhà xe, tài xế (dữ liệu GPS là dữ liệu cá nhân), nhà cung cấp thẻ nhiên liệu/TMS, đơn vị kiểm định (xem mục 3) |
| P7 | Chưa có quy trình phỏng vấn | – | Cần đủ các phần: hỏi xong mới giới thiệu app; xin đồng ý ghi âm; **không nhận dữ liệu thật** trong buổi đầu (gate L1 chưa qua); ghi chép theo mẫu (mục 6) |

---

## 2. Từng câu hỏi

### 2.1 Chủ đội xe

#### Chủ xe (1) — Quy mô đội xe và nơi lưu GPS, nhiên liệu, vận đơn
- **Đặc tả/app đang giả định:**
  - Khách hàng mục tiêu là nhà xe tải nội địa có xe sở hữu hoặc thuê dài hạn; pilot chọn 1–2 kiểu đội xe (§1.2, D-01).
  - Dữ liệu nằm trong Excel, phần mềm GPS và hóa đơn nhiên liệu; pilot chạy bằng CSV (§1.2, §3.4).
  - App nhận 7 template CSV (UTF-8) hoặc XLSX, tối đa 5 MB mỗi file (`ingestion.py`, `config.py`).
- **Phản biện:**
  - Đây là hai câu gộp lại (P2).
  - "Lưu ở đâu" quá chung: câu trả lời kiểu "trong Excel" không cho biết dữ liệu có đủ để tính Tier A/B hay không.
- **Hỏi lại thế nào:**
  1. Đội xe có bao nhiêu xe, loại gì (tải nhẹ, trung, nặng, đầu kéo), sở hữu hay thuê? Đã có hoặc định mua xe điện chưa?
  2. "Anh/chị kể lại chuyến hàng gần nhất: ai ghi, ghi vào đâu, có ghi khối lượng hàng (kg/tấn) theo từng vận đơn không, có ghi km không?"
  3. "Xe đổ dầu thế nào: tại trạm có hóa đơn theo biển số, bằng thẻ nhiên liệu, hay từ bồn tại bãi? Có sổ cấp phát theo xe không? Cuối tháng có kiểm tồn bồn không?"
  4. "Đang dùng phần mềm GPS hay quản lý vận tải nào? Xuất ra Excel được không? Cho tôi xem một file xuất mẫu đã xóa thông tin nhạy cảm."
- **Nghe thấy gì thì sao:**
  - Có thẻ nhiên liệu hoặc sổ cấp phát theo xe, và kiểm tồn bồn: Tier A khả thi, giá trị của app cao.
  - Chỉ có hóa đơn mua về bồn, không kiểm tồn, không ghi khối lượng hàng: app sẽ báo ngoại lệ `NO_ACTIVITY`/`MASS_MISSING` hàng loạt, số liệu phần lớn là ƯỚC TÍNH. Khi đó cần coi lại phân khúc pilot (D-01) hoặc bổ sung bước hướng dẫn nhà xe chuẩn bị dữ liệu.
- **App thiếu gì:**
  - **Mapping profile:** mỗi nhà xe xuất một kiểu cột khác nhau, app chưa lưu được cách ánh xạ cột (T4.5).
  - **Encoding:** app chỉ nhận CSV UTF-8. File CSV xuất từ Excel hay phần mềm cũ có thể dùng encoding khác (⚠ VERIFY bằng file mẫu thật). Cần tự nhận diện encoding hoặc hướng dẫn dùng XLSX (T4.10 mới).
  - **Hướng dẫn chuẩn bị dữ liệu:** chưa có checklist hay bảng tự đánh giá cho nhà xe (T4.11 mới).
  - **Đội xe lớn:** dữ liệu GPS dày vượt giới hạn 5 MB của import đồng bộ (T4.2).
  - **Chứng từ giấy:** cần OCR, nhưng OCR thuộc giai đoạn sau MVP.

#### Chủ xe (2) — Đã ai hỏi số liệu phát thải chưa, xử lý thế nào, mất bao lâu
- **Đặc tả/app đang giả định:** người trả tiền là nhà xe, hoặc chủ hàng/3PL cần số liệu Scope 3 từ nhà xe. Đặc tả ghi rõ đây chỉ là **giả thuyết** (§1.4).
- **Phản biện:** đây là câu tốt nhất của bộ. Cần đào sâu thêm:
  - lần gần nhất là khi nào
  - ai hỏi (chủ hàng nào, thị trường nào)
  - họ cần dạng gì: tổng kgCO2e, gCO2e/tkm, theo chuyến hay theo lô hàng
  - đã trả lời bằng cách nào
  - tốn bao nhiêu giờ công
  - nếu không trả lời được thì có mất đơn hàng không
  - có thể cho xem email hoặc bảng hỏi gốc không
- **Nghe thấy gì thì sao:**
  - Chưa ai hỏi: nhu cầu chưa xuất hiện. Đây là rủi ro B2 (xem `Part-II…md` §4.3); cân nhắc chuyển trọng tâm sang chủ hàng/3PL.
  - Có hỏi, nhưng trả lời bằng ước tính trong 1 giờ: khách chưa đánh giá cao "số liệu chính xác", phải bán bằng lý do khác (tiết kiệm thời gian, tin cậy).
  - Có hỏi và từng mất đơn hoặc bị chấm điểm thấp: đây là nhu cầu thật, kèm luôn số liệu nền cho chỉ số pilot "thời gian lập báo cáo" (§1.4).
- **App thiếu gì:**
  - App đã tính được phát thải theo khách hàng và theo chuyến (`emissions.py` `by_customer`; CSV có dòng theo chuyến và theo khách hàng).
  - Thiếu **bản trích riêng cho từng khách hàng**. Báo cáo hiện tại liệt kê **mọi** khách hàng của nhà xe, nên gửi cho một chủ hàng là lộ danh sách khách cho bên khác (T8.7 mới, ưu tiên cao).
  - Thiếu **báo cáo tiếng Anh** cho khách nước ngoài. PDF hiện chỉ có tiếng Việt (T8.8 mới).

#### Chủ xe (3) — Chi phí GPS/phần mềm hiện tại và 4 mức giá
- **Đặc tả/app đang giả định:** giá **chưa có** (D-06); dự kiến thu theo gói tháng hoặc năm qua PayOS (§1.2, §3.9). Các mức giá trong `Part-II…md` chỉ là giả thuyết (VERIFY-02).
- **Phản biện:**
  - Câu "đang trả bao nhiêu cho GPS" tốt: đó là chi phí thật, dùng làm điểm neo.
    - Lưu ý: thiết bị giám sát hành trình có thể là **bắt buộc** với xe kinh doanh vận tải (⚠ VERIFY; đặc tả nhắc NĐ 319/2026 hiệu lực 01/07/2027).
    - Chi phí bắt buộc không phản ánh mức sẵn sàng chi cho một phần mềm tự nguyện, nên đừng lấy nó làm giá tham chiếu trực tiếp.
  - Bốn mức "rẻ đến nghi ngờ / hợp lý / hơi đắt / quá đắt" là phương pháp Van Westendorp. Muốn dùng đúng:
    - chỉ hỏi **sau khi** người trả lời đã hiểu app làm gì (mô tả 2–3 câu hoặc demo ngắn)
    - hỏi **4 câu riêng**, cùng một đơn vị (VND/xe/tháng **hoặc** VND/tháng, đừng trộn)
    - đường cong Van Westendorp cần nhiều người trả lời; với khoảng 10 nhà xe, kết quả chỉ là tín hiệu, chưa phải mức giá
  - Còn thiếu các câu:
    - ngân sách phần mềm hằng năm
    - ai duyệt chi
    - thích trả theo xe, theo tháng hay theo mỗi lần lập báo cáo
    - "để trả khoản này, anh/chị sẽ cắt bớt chi phí nào?"
  - Đặc tả §9.4 cảnh báo nhà xe có biên lợi nhuận mỏng và nhạy giá.
- **Nghe thấy gì thì sao:**
  - Mức "hợp lý" thấp hơn chi phí vận hành mỗi khách: phải chuyển người trả tiền sang chủ hàng/3PL, hoặc tính phí theo báo cáo.
  - Không ai muốn trả nhưng chủ hàng ép phải có số liệu: mô hình "chủ hàng tài trợ cho nhà cung cấp của mình" đáng thử.
- **App thiếu gì:**
  - Toàn bộ phần thanh toán (S9) chưa có.
  - Đơn vị tính giá (theo xe, theo tháng hay theo báo cáo) quyết định thiết kế bảng gói (T9.1, BLK D-06).

#### Chủ xe (4) — Lo ngại khi chia sẻ GPS; ai quyết định mua
- **Đặc tả/app đang giả định:**
  - GPS gắn với tài xế là dữ liệu cá nhân nhạy cảm (§4.2).
  - App không cần GPS để tính phát thải: GPS chỉ để đối soát km, là tùy chọn, và giao diện không hiển thị tọa độ (quy tắc I14).
  - Người mua là Owner (§1.3).
- **Phản biện:**
  - Đây là hai câu gộp lại (P2), phải tách.
  - Hỏi "lo ngại lớn nhất" thường nhận câu trả lời chung chung là "bảo mật". Nên hỏi cụ thể:
    - dữ liệu nào nhạy cảm nhất với anh/chị: tuyến, khách hàng, giá cước hay vị trí tài xế?
    - đã từng bị lộ dữ liệu chưa?
    - điều kiện nào thì chịu chia sẻ: NDA, dữ liệu lưu tại Việt Nam, không chuyển cho bên thứ ba?
    - "Nếu không cần GPS, chỉ cần km đồng hồ và nhiên liệu thì sao?"
  - Ai quyết định mua: hỏi theo **quy trình**:
    - ai đề xuất
    - ai duyệt chi
    - ai dùng hằng ngày
    - khoản chi từ bao nhiêu thì cần chủ duyệt
- **Nghe thấy gì thì sao:**
  - Nếu lo ngại chính là "lộ khách hàng cho đối thủ", điểm bán hàng là: dữ liệu tách theo từng doanh nghiệp, lưu tại Việt Nam, và báo cáo gửi cho chủ hàng chỉ chứa phần của khách đó (cần T8.7).
  - Nếu người dùng hằng ngày là kế toán hoặc điều độ, thiết kế quy trình nhập liệu cho họ, không cho chủ.
- **App thiếu gì:** đây là các điều kiện của gate L1, bắt buộc trước khi nhận dữ liệu thật.
  - ghi nhận ủy quyền hoặc đồng ý chia sẻ dữ liệu (§3.5)
  - thông báo xử lý dữ liệu cho tài xế
  - DPA và điều khoản có phiên bản (T2.7)
  - quy trình xóa dữ liệu (GLP-025, T13.6)
  - mời thành viên và phân vai (T2.3)

#### Chủ xe (5) — Có dùng hồ sơ vay xanh tự động không, vì sao
- **Đặc tả/app đang giả định:**
  - App có Readiness Pack 8 phần (ZIP + manifest SHA-256) và kịch bản thay xe.
  - Đặc tả tuyên bố app **không** phải hồ sơ vay và **không** kết luận tín dụng (§1.1, `reporting.DISCLAIMER`).
- **Phản biện:**
  - Câu hỏi về tương lai (P1).
  - Câu hỏi dùng sai định vị sản phẩm (P4).
  - Đổi cách gọi thành "bộ dữ liệu chuẩn bị cho tài trợ đội xe xanh".
- **Hỏi lại thế nào** (hỏi về hành vi):
  - "2–3 năm tới có kế hoạch mua hoặc thay xe không, bao nhiêu xe?"
  - "Lần mua xe gần nhất có vay không, vay ở đâu, ngân hàng đòi giấy tờ gì, mất bao lâu?"
  - "Đã được mời gói vay xanh chưa? Điều kiện và lãi suất khác vay thường thế nào?"
  - "Có tính tới xe điện không? Rào cản là gì: giá, trạm sạc, quãng đường, giá trị bán lại?"
- **Nghe thấy gì thì sao:** nếu nhà xe không có kế hoạch mua xe trong 2–3 năm, Readiness Pack không phải lý do để mua app với họ. Khi đó hạ ưu tiên S11 và bán báo cáo phát thải trước.
- **App thiếu gì:**
  - **Gói tạo được từ báo cáo chưa phát hành hoặc dùng hệ số TEST.** `GET /reports/{id}/readiness-pack.zip` không kiểm trạng thái. Manifest có ghi trạng thái, nhưng ngân hàng dễ bỏ qua. Cần chặn, hoặc đóng dấu rõ "BẢN NHÁP / KHÔNG DÙNG ĐỂ NỘP" (T11.5 mới, **sửa trước khi đưa gói cho ngân hàng xem**).
  - Gói chưa đính kèm được báo giá xe và trạm sạc (T11.1).

### 2.2 Chủ hàng xuất khẩu

#### Chủ hàng (1) — Khách nước ngoài có đòi dữ liệu phát thải vận tải không
- **Đặc tả/app đang giả định:** chủ hàng cần số liệu Scope 3 từ nhà xe (§1.4). App chỉ tính **chặng đường bộ nội địa** (§1.2).
- **Phản biện:** đây là câu có/không. Nên hỏi:
  - lần gần nhất là khi nào
  - khách nào, thị trường nào
  - yêu cầu đến qua kênh nào: bảng hỏi nhà cung cấp, nền tảng chấm điểm, điều khoản hợp đồng (tên nền tảng cụ thể ⚠ VERIFY khi phỏng vấn)
  - có gắn với điểm nhà cung cấp hay điều kiện đơn hàng không
  - phạm vi họ cần: **chỉ chặng nội địa VN**, hay cả chặng biển/hàng không (thường do forwarder lo)?
  - đang dùng phương pháp nào: hệ số mặc định nhân tkm hay số đo thật?
- **Lưu ý tránh nhầm:** theo hiểu biết chung, CBAM của EU áp cho phát thải nằm trong một số hàng hóa (thép, nhôm, xi măng, phân bón…), **không** phải phát thải vận tải (⚠ VERIFY trước khi nhắc tới trong bán hàng).
- **Nghe thấy gì thì sao:**
  - Khách chỉ cần ước tính theo hệ số mặc định: số đo thật từ nhà xe chưa được định giá cao.
  - Khách cần cả chuỗi vận tải: app chỉ là một phần, nên hợp tác với forwarder hoặc 3PL.
- **App thiếu gì:**
  - Chưa có xuất dữ liệu dạng mà công cụ của chủ hàng nhập được (định dạng ⚠ VERIFY khi phỏng vấn).
  - Đa phương thức (biển, hàng không) nằm ngoài phạm vi, giữ là Won't-have.

#### Chủ hàng (2) — Hiện lấy số liệu từ nhà vận tải bằng cách nào
- **Phản biện:** câu tốt (hỏi hành vi). Bổ sung:
  - định dạng nhận
  - tần suất: theo lô, theo tháng hay theo năm
  - có phải tự tính hộ nhà xe không
  - có thuê tư vấn không, chi phí bao nhiêu
  - có bao nhiêu nhà xe cần thu thập
- **Nghe thấy gì thì sao:**
  - Chủ hàng phải gom số liệu từ nhiều nhà xe: có thể có sản phẩm cho chủ hàng (cổng thu thập số liệu từ nhà cung cấp). Đặc tả **chưa** có hướng này; nếu tín hiệu mạnh thì ghi thành quyết định mới cho PO.
  - Chủ hàng nhận theo lô hàng: app đã có tkm và kgCO2e theo vận đơn, cần bản trích cho đúng khách đó (T8.7).

#### Chủ hàng (3) — Số liệu nhà vận tải tự báo có đủ tin không, cần gì để tin
- **Đặc tả/app đang giả định:** độ tin cậy đến từ các yếu tố sau.
  - phương pháp ghi rõ (GLEC v3.3 / ISO 14083)
  - DQI
  - snapshot và hash, tái lập được
  - audit
  - Đặc tả thừa nhận đối thủ quốc tế đã có chứng nhận SFC cho công cụ (§9.4).
- **Phản biện:** câu có/không mang tính dẫn dắt (P3). Hỏi mở trước, đưa danh sách sau:
  - "Hiện kiểm số liệu nhà xe gửi bằng cách nào? Đã gặp số vô lý chưa?"
  - "Khách của anh/chị có yêu cầu kiểm định độc lập không?"
  - Chỉ sau đó mới đưa danh sách để xếp hạng: phương pháp ghi rõ / chỉ số chất lượng dữ liệu / truy vết về chứng từ / kiểm định bên thứ ba / công cụ được chứng nhận.
- **Nghe thấy gì thì sao:**
  - Nếu "kiểm định bên thứ ba" đứng đầu: app không thay được kiểm định. Phải hỗ trợ **kiểm định viên** (xuất gói bằng chứng, cho kiểm định viên quyền xem).
  - Nếu chủ hàng xếp "công cụ được chứng nhận" lên trên, lộ trình chứng nhận SFC (đặc tả G8) cần được đưa lên sớm.
- **App thiếu gì:**
  - Người nhận chưa có cách tự kiểm báo cáo không bị sửa. Hash có trong header file, nhưng chưa có cách tra cứu. Đây là chủ đề của D-08; phương án trang kiểm hash không lộ dữ liệu cần pháp lý duyệt (⚠ VERIFY).
  - Chưa hỗ trợ kiểm định viên (T13.8 mới).

### 2.3 Ngân hàng

#### Ngân hàng (1) — Hồ sơ vay xanh cho vận tải cần dữ liệu phát thải gì
- **Đặc tả/app đang giả định:** Readiness Pack đối chiếu các văn bản sau. Đặc tả ghi các văn bản này **chưa có link Công báo** (⚠ VERIFY).
  - QĐ 46/2026 Phụ lục I Mục B
  - QĐ 21/2025
  - TT 17/2022 sửa bởi TT 35/2026
- **Phản biện:** hỏi đúng người. Cán bộ tín dụng và bộ phận ESG/rủi ro môi trường cho câu trả lời khác nhau. Nên hỏi:
  - ngân hàng có gói vay xanh cho xe tải, xe điện hoặc trạm sạc không?
  - "xanh" được xác định theo danh mục nào?
  - **cần baseline phát thải, hay chỉ cần chứng minh tài sản thuộc danh mục** (ví dụ: xe điện)?
  - xin mẫu checklist hồ sơ
- **Nghe thấy gì thì sao:** nếu chỉ cần chứng minh tài sản thuộc danh mục, baseline phát thải ít giá trị với ngân hàng. Khi đó giá trị của gói nằm ở kế hoạch đầu tư và chứng từ, không phải ở con số kgCO2e.
- **App thiếu gì:**
  - Thiếu báo giá, thông số xe, kế hoạch trạm sạc (T11.1).
  - Cấu trúc gói đang cố định 8 phần. Mỗi ngân hàng có thể có checklist khác, nên cần mẫu cấu hình được (T11.1, chờ dữ liệu phỏng vấn).

#### Ngân hàng (2) — Hiện kiểm chứng ra sao, mất bao lâu
- **Phản biện:** câu tốt. Bổ sung:
  - ai kiểm: nội bộ hay thuê ngoài
  - chi phí
  - bước nào lâu nhất
  - đã từng từ chối hoặc trả hồ sơ vì thiếu thông tin môi trường chưa
- **App thiếu gì:** nếu ngân hàng kiểm bằng cách đối chiếu chứng từ gốc, gói hiện chỉ có `06-chung-tu-nguon.csv` liệt kê tên file và hash, **không kèm file gốc**. Cần gói bằng chứng có file gốc, có kiểm soát quyền (T11.6 mới).

#### Ngân hàng (3) — Có chấp nhận báo cáo có phiên bản và DQI do doanh nghiệp tự nộp không
- **Phản biện:** câu có/không (P3), và câu trả lời thường là "tùy". Hỏi điều kiện:
  - cần kiểm định độc lập?
  - cần doanh nghiệp ký xác nhận?
  - cần ngân hàng truy cập trực tiếp dữ liệu (share grant, D-08)?
  - cần định dạng máy đọc?
  - Giải thích DQI trước, rồi hỏi "ngân hàng sẽ dùng chỉ số này vào việc gì?"
  - **Không** để ngân hàng hiểu DQI là điểm tín dụng (§1.1, quy tắc I12).
- **Nghe thấy gì thì sao:**
  - Bắt buộc kiểm định bên thứ ba: app đóng vai trò giảm chi phí kiểm định (T13.8), không thay thế kiểm định.
  - Ngân hàng muốn truy cập trực tiếp: D-08 (chia sẻ có định danh) lên ưu tiên.

### 2.4 Nhà cung cấp GPS

#### GPS (1) — Có API cho bên thứ ba không, điều kiện gì
- **Đặc tả/app đang giả định:**
  - **Chưa có** tài liệu API xác minh của BA GPS hay Viettel V-Tracking (§3.5, §9.3).
  - App chỉ nhập file GPS; kết nối API bị chặn bởi gate L3 (T10.2).
- **Phản biện:** quá chung. Cần hỏi theo checklist §3.5:
  - tài liệu: OpenAPI hoặc Postman
  - xác thực và xoay token
  - trường dữ liệu theo dòng thiết bị: odo, cảm biến nhiên liệu, CAN bus, trạng thái khóa điện
  - lịch sử dữ liệu giữ bao lâu
  - rate limit, SLA
  - webhook hay polling
  - sandbox
  - phí API
  - hợp đồng và vai trò xử lý dữ liệu
  - **Câu quan trọng nhất cho MVP:** "Khách tự xuất Excel/CSV từ portal được không, gồm những cột gì?" Nếu được, app dùng ngay qua đường import file, không cần chờ gate L3.
- **App thiếu gì:**
  - Thiếu mẫu ánh xạ sẵn cho file xuất của từng vendor (T10.5 mới).
  - Adapter vendor vẫn BLK(L3).
  - Mức nhiên liệu từ cảm biến **không** phải lượng tiêu thụ (§3.5), app không được dùng nó thay cho Tier A.

#### GPS (2) — Chủ xe ủy quyền chia sẻ dữ liệu ra sao
- **Phản biện:** bổ sung:
  - hình thức ủy quyền: văn bản ký, OAuth hay cấp key trên portal
  - thu hồi thế nào
  - theo vendor, có cần đồng ý của tài xế không
  - vendor có chia sẻ dữ liệu cho bên khác không
  - ai chịu trách nhiệm khi lộ dữ liệu
- **App thiếu gì:** quản lý ủy quyền kết nối, theo yêu cầu §3.5 (bằng chứng hợp đồng, owner, phạm vi, ngày tạo/xoay/hết hạn credential). Đây là T10.3 và gate L1/L3.

---

## 3. Nhóm và câu hỏi còn thiếu

| Nhóm | Vì sao cần | Câu gợi ý |
|---|---|---|
| **3PL / forwarder** | Đặc tả §1.4 nêu là người trả tiền tiềm năng; app đã có mô-đun vận tải thuê ngoài | "Có báo cáo phát thải cho khách không? Thu số liệu từ nhà thầu phụ thế nào? Bao nhiêu nhà thầu?" |
| **Kế toán / người nhập liệu của nhà xe** | Họ là người dùng hằng ngày; chỉ số pilot "thời gian lập báo cáo" phụ thuộc vào họ | "Mỗi tháng mất bao nhiêu giờ tổng hợp số liệu xe? Dùng công cụ gì? Khó nhất là gì?" |
| **Tài xế** | GPS gắn tài xế là dữ liệu cá nhân nhạy cảm (§4.2, gate L1) | "Biết dữ liệu hành trình được dùng vào việc gì không? Điều gì làm anh/chị khó chịu?" |
| **Nhà cung cấp thẻ nhiên liệu / TMS** | Nguồn dữ liệu Tier A tốt nhất | "Khách xuất giao dịch theo biển số được không? Định dạng? Có API?" |
| **Đơn vị kiểm định / tư vấn** | Quyết định app thay thế hay hỗ trợ kiểm định | "Kiểm định phát thải vận tải hiện tốn bao nhiêu, mất bao lâu? Cần gì từ công cụ để kiểm nhanh hơn?" |

Câu bổ sung cho mọi nhóm:
- "Lần gần nhất việc này xảy ra là khi nào?"
- "Anh/chị đã thử giải quyết thế nào?"
- "Tôi nên nói chuyện với ai nữa?"

---

## 4. App còn thiếu gì (tổng hợp)

Mức ưu tiên do tôi **đề xuất**, PO chốt:
- **P0:** trước khi đi phỏng vấn hoặc demo
- **P1:** trước pilot có dữ liệu thật
- **P2:** trước khi thu phí
- **P3:** sau

| ID | Khoảng trống | Lộ ra từ câu | Ưu tiên | Task |
|---|---|---|---|---|
| G0 | Chưa có dữ liệu phỏng vấn nào; mọi giả thuyết thương mại (§1.4) chưa kiểm | tất cả | P0 | T0.10 mới |
| G1 | Readiness Pack tạo được từ báo cáo DRAFT/REVIEW hoặc dùng hệ số TEST, không chặn theo trạng thái | Chủ xe (5), NH (1) | P0 | T11.5 mới |
| G2 | Không có bản trích báo cáo **riêng cho một khách hàng**: báo cáo hiện lộ toàn bộ danh sách khách | Chủ xe (2), Chủ hàng (2) | P1 | T8.7 mới |
| G3 | Báo cáo PDF/CSV chỉ có tiếng Việt | Chủ xe (2), Chủ hàng (1) | P1 | T8.8 mới |
| G4 | Import kém linh hoạt: chỉ CSV UTF-8, chưa có mapping profile, chưa có mẫu cho file xuất của phần mềm phổ biến | Chủ xe (1), GPS (1) | P1 | T4.5, T4.10 mới, T10.5 mới |
| G5 | Chưa có hướng dẫn và bảng tự đánh giá dữ liệu cho nhà xe (sẵn sàng Tier A/B?) | Chủ xe (1) | P1 | T4.11 mới |
| G6 | Chưa có đồng ý/ủy quyền chia sẻ dữ liệu, thông báo cho tài xế, DPA, quy trình xóa (gate L1) | Chủ xe (4), GPS (2) | P1 | T2.7, T10.3, T13.6 |
| G7 | Chưa có đăng nhập thật và mời thành viên: người mua và người dùng là hai người khác nhau | Chủ xe (4) | P1 | T2.1–T2.3 |
| G8 | Tier B dựa vào "suất tiêu hao đã xác thực" nhưng chưa có bằng chứng xác thực (đính kèm, nguồn, người duyệt) | Chủ xe (1) | P2 | T3.5 mới |
| G9 | Gói bằng chứng chỉ liệt kê hash, không kèm file gốc | NH (2) | P2 | T11.6 mới |
| G10 | Thiếu báo giá xe, trạm sạc; cấu trúc gói cố định trong khi checklist mỗi ngân hàng có thể khác | NH (1) | P2 | T11.1 |
| G11 | Người nhận chưa tự kiểm được tính toàn vẹn báo cáo; chưa có chia sẻ có định danh | Chủ hàng (3), NH (3) | P2 | T11.2 (D-08) |
| G12 | Chưa có thanh toán; đơn vị tính giá chưa chốt | Chủ xe (3) | P2 | S9, D-06 |
| G13 | Chưa hỗ trợ kiểm định viên bên thứ ba (vai trò, gói xuất bằng chứng) | Chủ hàng (3), NH (3) | P3 | T13.8 mới |
| G14 | Chỉ đường bộ nội địa; chủ hàng có thể cần cả chuỗi | Chủ hàng (1) | Won't (ghi rõ trong sales) | – |

---

## 5. Kế hoạch phỏng vấn (đề xuất — PO chốt)

- **Số lượng gợi ý** (đề xuất của tôi, không có trong đặc tả):
  - 8–12 nhà xe, khác quy mô
  - 3–5 chủ hàng xuất khẩu
  - 2–3 đơn vị 3PL/forwarder
  - 2–3 ngân hàng (nếu được, gặp cả cán bộ tín dụng lẫn bộ phận ESG)
  - 2 nhà cung cấp GPS
- **Cách làm:**
  - Mỗi buổi 30–45 phút.
  - Hỏi về vấn đề trước, **không demo** trước khi hỏi xong.
  - Xin đồng ý ghi âm.
  - Không nhận dữ liệu thật của khách (gate L1 chưa qua); chỉ xem file mẫu đã che thông tin.
  - Ghi chép theo mẫu ở mục 6; tổng hợp sau mỗi 5 buổi.
- **Kết quả cần cập nhật vào repo:**
  - quyết định D-01 (phân khúc), D-06 (giá), D-07 (vendor GPS đầu tiên), D-08 (chia sẻ cho ngân hàng)
  - các giả thuyết H4–H6 và I6 trong `Part-II…md`
  - `open_questions` trong `docs/CHECKPOINT.md`
- **Ngưỡng ra quyết định:** PO đặt **trước** khi phỏng vấn, để tránh diễn giải theo ý muốn. Ví dụ dạng: "Nếu dưới X/10 nhà xe từng bị hỏi số liệu phát thải → chuyển trọng tâm người trả tiền sang chủ hàng/3PL". Giá trị X: **PO chốt**.

## 6. Mẫu ghi chép một buổi phỏng vấn

```yaml
id: PV-001
date: YYYY-MM-DD
nhom: chu_xe | chu_hang | 3pl | ngan_hang | gps | khac
to_chuc: "(ẩn danh nếu cần)"
nguoi_tra_loi_vai_tro: ""
dong_y_ghi_am: true|false
quy_mo: "số xe / doanh thu / số nhà xe quản lý"
su_kien_qua_khu:        # chỉ ghi điều đã xảy ra, có thời điểm cụ thể
  - ""
du_lieu_hien_co:        # nhà xe: nhiên liệu theo xe? khối lượng theo vận đơn? kiểm tồn bồn? GPS xuất được?
  nhien_lieu_theo_xe: co|khong|mot_phan
  khoi_luong_theo_van_don: co|khong|mot_phan
  kiem_ton_bon: co|khong
  xuat_file: "phần mềm / định dạng"
gia:                    # Van Westendorp, cùng một đơn vị
  don_vi: "VND/xe/thang | VND/thang"
  re_den_nghi_ngo: null
  re_hop_ly: null
  hoi_dat: null
  qua_dat: null
  nguoi_duyet_chi: ""
lo_ngai: []
trich_dan_nguyen_van: []
gia_thuyet_bi_anh_huong: [H4, H5, H6, I6, D-01, D-06, D-07, D-08]
xac_nhan_hay_bac_bo: ""
viec_tiep_theo: ""
gioi_thieu_them: []
```
