# Giao diện và trải nghiệm cuộn LogisTrust

## Kiểm kê trước khi sửa

LogisTrust dùng Next.js 16.4.6, React 19.3.0, Tailwind CSS 4.3.3 qua Turbopack và Inter. Bản production xuất tĩnh, FastAPI phục vụ trang và API cùng nguồn. Repo dùng CSS và React cho tương tác giao diện. Các hiệu ứng mới dùng khả năng có sẵn của trình duyệt.

| Route | Luồng và điều khiển hiện có |
| --- | --- |
| `/` | Bắt đầu với dữ liệu thật hoặc bộ mẫu, chọn kỳ, đọc KPI và xu hướng, xem chuyến gần đây, mở tài trợ xanh và xuất báo cáo của kỳ. |
| `/import` | Bảy biểu mẫu CSV/XLSX, tải mẫu, chọn và nhập tệp, thử lại, xem lỗi và hoàn tác lần nhập với lý do. |
| `/fleet` | Xem và thêm xe với biển số, loại xe, tải trọng, nhiên liệu, sở hữu, năm sản xuất và suất tiêu hao xác thực. |
| `/operations` | Xem theo kỳ, mở chi tiết chuyến, chặng và vận đơn, xem sổ năng lượng, đối soát GPS và vận chuyển thuê ngoài. |
| `/quality` | Xem DQI, lọc ngoại lệ, xử lý ngoại lệ kèm lý do, chuyển sang tính phát thải. |
| `/reports` | Tính theo kỳ, chọn lần tính và tab chi tiết, tạo phiên bản, gửi duyệt, phát hành theo quyền, xuất PDF/CSV và tải Pack. |
| `/readiness` | Mô phỏng diesel–EV, chi phí và độ nhạy, xem kế hoạch, tải bản nháp và Pack đã chốt, chọn tệp được chia sẻ, đặt hạn, sao chép hoặc thu hồi quyền và xem yêu cầu bổ sung. |
| `/settings` | Sửa thông tin tổ chức, chọn theme và ngôn ngữ, nạp hoặc tải dữ liệu mẫu, xác nhận tạo không gian trống. |
| `/methods` | Tra cứu phương pháp tính, hệ số, ranh giới và các ca đối chiếu. |
| `/admin` | Xem sổ hệ số, tạo, duyệt và ngừng dùng hệ số theo quyền và lý do. |
| `/legal` | Tìm văn bản theo từ khóa, duyệt nhóm và mở nguồn. |
| `/assistant` | Gửi câu hỏi, dùng câu hỏi gợi ý, xem câu trả lời và nguồn. |
| `/review` | Mở Pack bằng liên kết mời, kiểm tra quyền và thời hạn, xem baseline và hàm băm, tải tệp được cấp quyền và yêu cầu bổ sung. |
| `/_not-found` | Phản hồi mặc định của Next.js cho đường dẫn thiếu. |

Shell chung giữ thanh bên thu gọn, menu di động, menu dữ liệu mẫu, bộ chọn kỳ, chế độ tester và đăng xuất, biểu mẫu mã Admin, tiếng Việt/Anh, theme sáng/tối/hệ thống, thông báo theo trạng thái và trợ lý nổi. Các điều khiển chia sẻ giữ nguyên xử lý mã mời trong URL fragment. Kiểm kê bao gồm khung modal dùng chung, menu có vùng cuộn riêng và hộp xác nhận gốc của trình duyệt.

## Bảng màu được khóa

Các biến dưới đây lấy trực tiếp từ giao diện trước thay đổi trong `glp/web/src/app/globals.css`. Các lớp phủ mới dùng `color-mix()` trên các biến hiện có. Font Inter và các màu trạng thái tiếp tục dùng chung toàn ứng dụng.

| Biến CSS | Sáng | Tối |
| --- | --- | --- |
| `--color-surface` | `#ffffff` | `#16242a` |
| `--color-page` | `#f2f2f2` | `#0e171b` |
| `--color-ink` | `#17262b` | `#e3ecee` |
| `--color-muted` | `#59696f` | `#9fb2b8` |
| `--color-line` | `#e1e5e6` | `#2a3b42` |
| `--color-brand` | `#1f7f5e` | `#1f7f5e` |
| `--color-brand-dark` | `#176549` | `#176549` |
| `--color-brand-soft` | `#e2f3eb` | `#163a2f` |
| `--color-brand-ink` | `var(--color-brand-dark)` | `#7fd8b1` |
| `--color-navy` | `#0f3a46` | `#0a252d` |
| `--color-navy-2` | `#16505e` | `#12404b` |
| `--color-navy-line` | `#22606f` | `#1d5260` |
| `--color-lime` | `#a8cb74` | `#a8cb74` |
| `--color-lime-soft` | `#eef5e3` | `#26361a` |
| `--color-leaf` | `#3caf85` | `#3caf85` |
| `--color-teal` | `#1b9ab6` | `#1b9ab6` |
| `--color-teal-dark` | `#13708a` | `#7fd0e4` |
| `--color-teal-soft` | `#e0f1f5` | `#123845` |
| `--color-bar` | `#a6d6e1` | `#2c6474` |
| `--color-chart-edge` | `#35735e` | `#95b0b7` |
| `--color-ok-line` | `#b6dfcb` | `#2b5c48` |
| `--color-warn` | `#8a5a00` | `#f0c46a` |
| `--color-warn-soft` | `#fdf1d8` | `#3a2f14` |
| `--color-warn-line` | `#ecd9a8` | `#5e4b1d` |
| `--color-bad` | `#a3342a` | `#ff9c8f` |
| `--color-bad-soft` | `#fbe9e6` | `#3e1e1a` |
| `--color-bad-line` | `#ecc2bb` | `#6e3129` |
| `--color-control` | `#7b8d89` | `#72878e` |
| `--color-focus` | `var(--color-brand-dark)` | `var(--color-brand-ink)` |
| `--color-on-lime` | `#17262b` | `#17262b` |
| `--color-on-navy-muted` | `color-mix(in srgb, white 76%, var(--color-navy))` | Cùng công thức, với navy tối |
| `--color-on-navy-warn` | `#f2c56b` | `#f2c56b` |

Trong vùng `.on-navy`, vòng focus dùng `var(--color-lime)` ở cả hai chế độ.

## Bố cục, cuộn và ảnh rừng

- Tham chiếu Dusk qua trình duyệt ở desktop và mobile. Trang dùng phần mở đầu hai cột, khung nội dung có lề rộng, thanh cố định đổi sang nền mờ khi qua phần mở đầu, chuyển động nhẹ của ảnh và biểu đồ xuất hiện theo vùng nhìn. Cuộn bánh xe là cuộn gốc của trình duyệt. [Bản tham chiếu Dusk](https://www.usehallmark.com/themes/dusk/)
- LogisTrust dùng một thanh trên cùng bám mép màn hình, ba lối tắt nghiệp vụ trên desktop và thanh bên riêng. Trang Tổng quan đưa tiêu đề và thao tác sang trái, dữ liệu mẫu hoặc thẻ tài trợ sang phải. KPI, biểu đồ và chuyến đi xếp thành các phần bên dưới. Trên màn hình hẹp, các phần xếp dọc và bảng giữ vùng cuộn riêng.
- Header đổi nền qua `IntersectionObserver`. Lớp ảnh và biểu đồ chuyển động bằng CSS scroll timeline, dùng `transform` và `opacity`. Cuộn chuột, trackpad, cảm ứng, bàn phím và các vùng cuộn lồng nhau dùng hành vi gốc của trình duyệt. Chế độ giảm chuyển động và các trình duyệt thiếu scroll timeline dùng trạng thái tĩnh. Phối cảnh ảnh chỉ chạy với con trỏ chính có độ chính xác cao.
- Ảnh mặc định đặt tại `glp/web/public/images/forest-bg.webp` và được phục vụ tại `/images/forest-bg.webp`. Đặt ảnh mới trong `public/images/` rồi đổi `--app-forest-bg` tại `glp/web/src/app/globals.css` thành `url("/images/ten-anh.webp")`. Nếu đường dẫn tùy chỉnh lỗi, trình duyệt còn lớp ảnh mặc định bên dưới. Nền dự phòng cuối cùng là `--color-page`.
- Ảnh WebP 1920 × 640, dung lượng 113.532 byte. Ảnh được tạo bằng ImageGen tích hợp với mô tả rừng thường xanh Tây Nguyên nhìn từ sườn đồi lúc trời xanh sớm, có các lớp tán thông và sương xanh xám, khoảng trống dịu ở góc trên trái, tán dày ở phải và phía dưới, không chữ, người hay công trình.

## Phạm vi kiểm tra

Đối chiếu cây cú pháp TypeScript/JSX của 27 tệp với bản trước, gồm 111 trình xử lý sự kiện, 147 lời gọi API, tải tệp hoặc hook liên quan và 121 thuộc tính điều khiển. Đối chiếu nguyên văn 57 khai báo màu. Build tĩnh và kiểm tra TypeScript đạt. Repo chỉ khai báo các lệnh `dev`, `build` và `start`. Bộ kiểm thử API Windows đạt 38 ca, với một ca PDF dành cho Linux được loại khỏi lần chạy.

Trên trình duyệt, kiểm tra cuộn và header bám mép, giao diện sáng/tối, mở menu ở 320 px, cuộn ngang bảng bằng bàn phím, nạp mẫu, mô phỏng EV và tải CSV báo cáo. Kiểm tra trang Tổng quan ở 320, 375, 768, 1024, 1280 và 1440 px và mở đủ 13 route nghiệp vụ ở 320 px. Các phép kiểm tra này đánh giá hành vi trong preview thử nghiệm.

Phép tính tương phản dùng cả hai cực đen/trắng phía sau lớp phủ. Trong các cặp đo ở header, khung mở đầu và thẻ tài trợ, chữ có tỷ lệ thấp nhất 5,00:1 và viền điều khiển có tỷ lệ thấp nhất 3,06:1.

## Giao diện song ngữ và chuyển động nâng cao

Nút **VI | EN** nằm trên thanh điều hướng, trong drawer di động, trong tùy chọn người dùng và ở trang người duyệt. `glp/web/src/components/ui.tsx` chứa `LangSwitch`. `glp/web/src/lib/i18n.tsx` điều phối `localStorage`, tiêu đề tài liệu, `html lang` và vị trí cuộn. Danh mục `glp/web/src/lib/locales/vi.ts` và `en.ts` có 507 khóa mỗi bản, được kiểm tra bằng kiểu `MessageKey`. Các nhãn nghiệp vụ nhận từ máy chủ có bản hiển thị tương ứng trong `display.ts`, `reference.ts` và `handoff.ts`. Thông báo đang hiển thị đổi theo ngôn ngữ vừa chọn.

LogisTrust, GLEC, ISO, DQI, SHA-256, tên sản phẩm Readiness Pack, tên riêng, mã văn bản và mã kỹ thuật giữ cách viết gốc. Dữ liệu do người dùng nhập, tên đối tác, tên địa danh và tệp tải về giữ nội dung nguồn. Thư viện pháp lý có tóm tắt tiếng Anh cho danh mục hiện có. Trợ lý hiển thị bản tiếng Anh của các trích đoạn tương ứng trong kho hiện tại và cho mở nguồn tiếng Việt khi có trích đoạn mới chưa có bản dịch.

| Lớp chuyển động | Cách triển khai |
| --- | --- |
| Phần mở đầu | Tiêu đề mở theo mặt nạ, sau đó mô tả và thao tác xuất hiện lệch nhịp 65 ms. |
| Cuộn | Header bám mép, thanh tiến độ 2 px, ảnh rừng và lớp tán sáng dịch chuyển khác nhau. Thẻ và biểu đồ xuất hiện theo vị trí trong vùng nhìn. |
| Ánh sáng tán rừng | Mảng sáng dịu trôi chậm 30 giây, dùng lại màu nhấn của LogisTrust. |
| Phản hồi thao tác | Viền thẻ theo con trỏ chuột, nút dịch nhẹ và thu về 0,97 khi nhấn, vạch nền trượt giữa lựa chọn ngôn ngữ, giao diện và bộ lọc. |
| Trạng thái | Drawer, menu và hộp thoại xuất hiện bằng dịch chuyển, mờ dần và đổi tỷ lệ nhẹ. Trạng thái tải dùng khung xương có vệt sáng. |

Tốc độ và khoảng dịch chỉnh tại `glp/web/src/app/motion.css` qua `--motion-enter`, `--motion-overlay`, `--motion-step`, `--motion-lift`, `--motion-ambient` và `--motion-section-offset`. Ảnh WebP và biến `--app-forest-bg` dùng cấu hình ở trên. Cuộn bánh xe dùng cơ chế gốc của trình duyệt như bản tham chiếu. Các hiệu ứng bổ sung đi theo vị trí cuộn, giới hạn hiệu ứng con trỏ trên thiết bị có chuột và tuân theo `prefers-reduced-motion`.

### Kiểm tra lượt cập nhật song ngữ

Production build, TypeScript và kiểm tra khoảng trắng của Git đạt. Đã kiểm tra 13 route trong cả hai ngôn ngữ ở 320 px, với kết quả không tràn ngang. Đã thử bộ chọn ngôn ngữ trong drawer, phản hồi tải CSV, câu trả lời của trợ lý và trạng thái chỉnh báo cáo. Trong phép thử trên báo cáo, vị trí cuộn giữ ở 1.642 px, ghi chú đang nhập và tab vận đơn giữ nguyên. 38 kiểm thử API Windows đạt, một ca PDF dành cho Linux được loại khỏi lần chạy. Đối chiếu mã xác nhận 69 biểu thức gọi API hoặc lấy tệp và 57 khai báo màu giữ nguyên. Repo chưa cấu hình lint. Chưa đo FPS trên thiết bị vật lý.

### 32 tệp thay đổi trong lượt cập nhật song ngữ

```text
docs/CHECKPOINT.md
docs/UI-FOREST.md
glp/web/src/app/admin/page.tsx
glp/web/src/app/assistant/page.tsx
glp/web/src/app/fleet/page.tsx
glp/web/src/app/import/page.tsx
glp/web/src/app/layout.tsx
glp/web/src/app/legal/page.tsx
glp/web/src/app/methods/page.tsx
glp/web/src/app/motion.css
glp/web/src/app/not-found.tsx
glp/web/src/app/operations/page.tsx
glp/web/src/app/page.tsx
glp/web/src/app/quality/page.tsx
glp/web/src/app/readiness/page.tsx
glp/web/src/app/reports/page.tsx
glp/web/src/app/review/page.tsx
glp/web/src/app/settings/page.tsx
glp/web/src/components/Chat.tsx
glp/web/src/components/MotionEffects.tsx
glp/web/src/components/PackHandoff.tsx
glp/web/src/components/Shell.tsx
glp/web/src/components/bits.tsx
glp/web/src/components/ui.tsx
glp/web/src/lib/api.ts
glp/web/src/lib/display.ts
glp/web/src/lib/fmt.ts
glp/web/src/lib/handoff.ts
glp/web/src/lib/i18n.tsx
glp/web/src/lib/locales/en.ts
glp/web/src/lib/locales/vi.ts
glp/web/src/lib/reference.ts
```
