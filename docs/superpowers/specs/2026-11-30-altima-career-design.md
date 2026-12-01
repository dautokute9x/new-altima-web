# Thiết kế: Site công ty ALTIMA mới + ALTIMA CAREER, nối vào ALTIMA ONE

Ngày: 2026-11-30 · Trạng thái: chờ duyệt (đã có câu trả lời 4 câu hỏi mở, xem 5.6)

## 1. Mục đích và lý do

ALTIMA muốn hệ thống web chuyên nghiệp hơn, theo mô hình ba khối:

- **ALTIMA**: site công ty, dành cho doanh nghiệp.
- **ALTIMA CAREER**: site tuyển dụng, dành cho ứng viên. Tên này thay cho ALTIMA CONNECT.
- **ALTIMA ONE**: hệ thống quản lý nội bộ. Đã có sẵn trong repo `hr-tokutei-web`, khoảng 30 người dùng.

Hiện nay:

- Site altima-co.com làm bằng Webflow, chỉ có tiếng Nhật.
- Ứng viên không làm được gì trên site.
- Hai form của doanh nghiệp (liên hệ, tải tài liệu) đi vào Webflow và email, nhân viên phải chép tay sang Google Sheets/Excel hoặc ALTIMA ONE.

Hai mục tiêu:

1. Ứng viên tự tìm việc và điền thông tin dễ dàng, bằng tiếng mẹ đẻ.
2. Nhân viên nhận hồ sơ thẳng trong ALTIMA ONE, không nhập lại bằng tay.

## 2. Mục tiêu, không phải mục tiêu, phản mục tiêu

**Mục tiêu**

- Site công ty mới theo **Hướng B (Ấm áp, hai lối vào)** trong canvas mẫu. Thay toàn bộ site Webflow.
- ALTIMA CAREER có:
  - trang tìm việc có bộ lọc,
  - trang chi tiết việc làm,
  - form ứng tuyển 3 bước trên điện thoại (đã duyệt mẫu),
  - "Đăng ký CV" khi ứng viên chưa chọn việc cụ thể.
- ALTIMA CAREER có 5 ngôn ngữ: Tiếng Việt, Bahasa Indonesia, မြန်မာ, English, 日本語.
- Mọi hồ sơ ứng viên và mọi liên hệ / yêu cầu tài liệu của doanh nghiệp vào một hàng **"Chờ duyệt"** trong ALTIMA ONE. Nhân viên duyệt bằng một lần bấm thì ra hồ sơ ứng viên (PERSON) và lần tiến cử (APPLICATION), hoặc ra công ty / liên hệ.
- Nhân viên chọn đơn tuyển nào được **đăng công khai** ngay trong ALTIMA ONE.

**Không phải mục tiêu (giai đoạn này)**

- Tài khoản ứng viên (đăng nhập, tự sửa CV, xem tiến độ). Có thể làm sau, dùng lại form và hàng chờ duyệt.
- Gửi email hoặc SMS tự động cho ứng viên. ALTIMA ONE chưa có chức năng gửi thư.
- Bản tiếng Anh của site công ty.
- Viết lại các phần có sẵn của ALTIMA ONE.

**Phản mục tiêu (làm được nhưng vẫn coi là thất bại)**

- Site công khai đọc được dữ liệu ứng viên hoặc dữ liệu nhạy cảm (số hộ chiếu, thẻ lưu trú).
- Hồ sơ từ site tự thành PERSON mà không qua nhân viên duyệt, làm tạo người trùng hoặc rác.
- Form dài, khó điền trên điện thoại, chỉ có tiếng Nhật.
- Đổi site làm mất thứ hạng tìm kiếm hiện có của altima-co.com (link cũ trả về 404).

## 3. Ràng buộc

- ALTIMA ONE dùng Node.js 24, SQLite, không framework, gần như không có thư viện phụ thuộc. Mọi bảng nằm trong `DATA_TABLES` (`src/domain/Schema.js`). Thêm cột thì tăng `SCHEMA_VERSION`, hiện là 37.
- ALTIMA ONE chạy sau reverse proxy (Caddy, `compose.yml` mở cổng 127.0.0.1:3000). API hiện chỉ có `/api/rpc` cho người đã đăng nhập, có kiểm tra origin và CSRF.
- Tệp đính kèm lưu dạng BLOB trong SQLite, mỗi tệp tối đa 10 MB, nhận PDF / JPG / PNG.
- Đã có sẵn: kiểm tra trùng người (tên + ngày sinh + quốc tịch, hoặc số hộ chiếu), danh mục `nguon` (nguồn ứng viên), phân quyền theo vai trò và phạm vi.
- Giấy phép ghi trên site: 有料職業紹介 13-ユ-310858, 登録支援機関 19登-001097, 労働者派遣事業 派13-316361.

## 4. Các cách đã cân nhắc

**Toàn hệ thống** (người dùng chọn **C**):

- A. Webflow + ATS có sẵn: nhanh nhưng không có nghiệp vụ đặc thù (在留資格, 支援義務), vẫn phải dùng Excel.
- B. Webflow + kintone: nhân viên tự cấu hình được, nhưng ALTIMA ONE đã làm phần này rồi.
- **C. Tự xây.** Thực tế là xây mặt tiền công khai và nối vào ALTIMA ONE có sẵn.

**Cách nối** (người dùng chọn **1**):

- **1. Site công khai tách riêng. ALTIMA ONE thêm một API công khai rất hẹp**, chỉ liệt kê việc đã đăng và nhận hồ sơ vào hàng chờ. Site công khai không đọc được dữ liệu ứng viên.
- 2. Thêm trang công khai ngay trong server ALTIMA ONE: người ngoài truy cập thẳng vào server giữ dữ liệu nhạy cảm.
- 3. Site công khai có cơ sở dữ liệu riêng, đồng bộ định kỳ: dữ liệu lệch nhau, nhiều chỗ hỏng, không đáng với 30 người dùng.

**Tài khoản ứng viên** (người dùng chọn **A, không có tài khoản**). Có tài khoản thì khối lượng gấp 2–3 lần, cần email / SMS, và API phải đọc được dữ liệu ứng viên.

**Giao diện site công ty** (người dùng chọn **Hướng B** trên canvas). Form ứng tuyển trên điện thoại đã được duyệt. Trang tìm việc theo mẫu trên canvas, người dùng không có góp ý.

## 5. Phần đã quyết định

### 5.1 Hình dạng hệ thống

```
Trình duyệt ──► Site công khai (Node, render HTML phía máy chủ)
                  ├─ altima-co.com           : site công ty (tiếng Nhật)
                  └─ career.altima-co.com    : ALTIMA CAREER (5 ngôn ngữ)
                        │  gọi từ máy chủ tới máy chủ, có khóa API
                        ▼
                ALTIMA ONE  /api/public/*  (API hẹp, chỉ 3 việc)
                  ├─ GET  /api/public/jobs?lang=   : đơn tuyển đã đăng công khai, chỉ trường công khai
                  ├─ GET  /api/public/news         : tin tức đã xuất bản (xem 5.6, quyết định 2)
                  └─ POST /api/public/submissions  : 1 endpoint cho cả 4 loại (`loai`):
                                                     ung_tuyen / dang_ky_cv (kèm ảnh / CV) và
                                                     lien_he / tai_lieu của doanh nghiệp → hàng chờ duyệt
```

- Bản đã làm (kế hoạch 1/2) gộp "applications" và "inquiries" thành `POST /api/public/submissions`. Tệp: ảnh chân dung bắt buộc (jpg / png, ≤ 3 MB), CV không bắt buộc (pdf / jpg / png, ≤ 7 MB). `tinh_thanh` phải đúng tên 都道府県 (vd. `東京都`); `dong_y: true` bắt buộc ở cả 4 loại.

- Trình duyệt **không** gọi thẳng ALTIMA ONE. Chỉ máy chủ của site công khai gọi, bằng khóa API bí mật. Nhờ đó, nếu muốn, ALTIMA ONE vẫn có thể chỉ mở cho mạng nội bộ / IP của site công khai.
- API công khai không có endpoint đọc PERSON, APPLICATION hay tệp. Chỉ ghi vào bảng chờ duyệt và chỉ đọc các trường công khai của đơn tuyển.

### 5.2 Thay đổi trong ALTIMA ONE (repo `hr-tokutei-web`)

- **Đơn tuyển (JOB_ORDER) thêm các cột công khai** (tăng SCHEMA_VERSION):
  - cờ đăng công khai,
  - tiêu đề công khai,
  - mô tả công khai,
  - lương hiển thị,
  - yêu cầu tiếng Nhật,
  - ứng viên nhận (ở Nhật / ngoài Nhật / cả hai),
  - có ký túc xá.

  Tên công ty **không** bao giờ ra API công khai. Chỉ ra tỉnh và lĩnh vực.
- **Bảng mới cho hàng chờ duyệt**: loại (ứng tuyển / đăng ký CV / liên hệ doanh nghiệp / yêu cầu tài liệu), dữ liệu form, đơn tuyển liên quan, ngôn ngữ, mã hồ sơ, trạng thái (mới / đã duyệt / từ chối / trùng), người xử lý, thời điểm. Tệp ảnh / CV lưu như tệp đính kèm hiện có.
- **Màn hình "Chờ duyệt"**:
  - Danh sách hồ sơ mới, xem chi tiết, thấy cảnh báo trùng người (dùng kiểm tra trùng có sẵn).
  - Nút **Duyệt**: tạo PERSON, gán `nguon` = "ALTIMA CAREER", gắn tệp. Nếu hồ sơ ứng tuyển một việc cụ thể thì tạo thêm APPLICATION.
  - Nút **Gộp vào người đã có**, nút **Từ chối**.
  - Liên hệ doanh nghiệp: nút **Tạo công ty + liên hệ**, hoặc gắn vào công ty đã có.
- **"Việc cần làm"** hiện số hồ sơ chờ duyệt cho những vai trò được xử lý.
- **Nhập liệu tại API**: kiểm tra độ dài, kiểu và giá trị cho từng trường; kiểm tra loại tệp và kích thước (theo giới hạn 10 MB hiện có); giới hạn lượt gọi; so khóa API theo thời gian hằng định.

### 5.3 Site công khai (repo mới)

- Node 24, không framework, cùng phong cách với ALTIMA ONE. Render HTML phía máy chủ để tốt cho SEO.
- Bản dịch nằm trong tệp theo ngôn ngữ.
- Đường dẫn theo ngôn ngữ: `career.altima-co.com/vi/…`, `/id/`, `/my/`, `/en/`, `/ja/`. Có `hreflang`, sitemap, và `lang` đúng trên thẻ `<html>`.
- Danh sách việc làm lấy từ ALTIMA ONE, lưu cache ngắn ở máy chủ. Nếu ALTIMA ONE không trả lời thì vẫn hiện bản cache cũ.
- Chống spam form: honeypot, giới hạn lượt gửi theo IP, có thể thêm captcha sau nếu cần.
- Sau khi gửi: màn hình "Đã nhận hồ sơ" kèm mã hồ sơ, như mẫu đã duyệt.
- Có trang chính sách bảo mật, và ô đồng ý bắt buộc trước khi gửi.
- Site công ty: Hướng B, tiếng Nhật. Chuyển hướng 301 mọi đường dẫn cũ của Webflow sang trang mới tương ứng. Yêu cầu tài liệu hiện link tải ngay sau khi gửi (vì không có email) và ghi lại lead.
- Thiết kế phải dùng tốt ở khổ điện thoại, đạt chuẩn truy cập WCAG AA: có nhãn cho ô nhập, độ tương phản đủ, vùng bấm từ 44px.

### 5.4 Giao diện

Theo canvas https://claude.ai/artifact/X7nwYiFgBjzkJia2U1Y6Pr:

- Site công ty theo Hướng B: xanh đậm #22372f, nhấn vàng #f0b44c, Noto Sans JP + Inter.
- ALTIMA CAREER: xanh dương #1e5a8c, nhấn vàng, Be Vietnam Pro.
- Form ứng tuyển đúng như artboard Career-Apply.

### 5.5 Các điểm Claude tự quyết (người dùng có thể sửa)

- **Đường dẫn Webflow cũ cần chuyển hướng 301** (lấy từ site thật ngày 2026-11-30):
  - `/`
  - `/about-altima/about-us`
  - `/business/service`
  - `/business/support-service`
  - `/contact`
  - `/request-documents`
  - `/new-service-announcement/service-1` (đang trống)
  - `/news-info/news`
  - `/news/<id>`
- **Form liên hệ / yêu cầu tài liệu của doanh nghiệp** giữ các trường của Webflow hiện tại: 企業名, 事業種, ご担当者名, メール, 電話, 外国人雇用経験 (はい/いいえ), お問い合わせ内容. Thêm **都道府県** để đủ dữ liệu tạo công ty (kiểm tra trùng công ty cần tên pháp nhân + tên cơ sở; tên cơ sở để nhân viên điền lúc duyệt).
- **Bộ lọc trang tìm việc**:
  - Khu vực (Kanto / Kansai…) suy ra từ cột tỉnh có sẵn.
  - Nhãn visa lấy từ cột tư cách lưu trú mới của đơn tuyển, dùng danh mục có sẵn.
  - Bỏ hai bộ lọc "đã có chứng chỉ kỹ năng" và "xong TTS 3 năm" ở giai đoạn này: đó là điều kiện của ứng viên, đã hỏi trong form, nên không cần làm cột cho đơn tuyển.
- **Kích thước request**: ảnh + CV có thể vượt giới hạn JSON 15 MB hiện tại. API công khai nhận multipart hoặc tăng giới hạn riêng cho endpoint đó.
- **Đơn tuyển hết người hoặc bị hủy** (`trang_thai_don` khác `dang_mo`) thì tự ẩn khỏi site công khai.

### 5.6 Quyết định của người dùng cho 4 câu hỏi mở (2026-11-30)

1. **Ngôn ngữ của tin tuyển dụng**
   - Nhân viên viết tiêu đề và mô tả công khai bằng **tiếng Nhật và tiếng Việt**, nên mỗi ngôn ngữ có cột riêng trong JOB_ORDER.
   - Trang tiếng Indonesia, Myanmar và tiếng Anh: chữ giao diện đã được dịch, còn nội dung tin hiện bản tiếng Nhật kèm nút "dịch tự động" cho ứng viên. Nút này mở dịch vụ dịch bên ngoài trong tab mới, máy chủ không gọi API dịch.
   - Trang chi tiết việc làm ở 3 ngôn ngữ đó trỏ `canonical` về bản tiếng Nhật, tránh bị coi là trang trùng lặp.
2. **Tin tức và bài viết trên site công ty**
   - ALTIMA ONE có thêm màn hình "Tin tức" đơn giản: tiêu đề, ngày, loại (お知らせ / メディア / セミナー), nội dung, ảnh, trạng thái nháp / xuất bản.
   - Site công khai đọc tin đã xuất bản qua `GET /api/public/news`.
   - Bài cũ trên Webflow được chuyển hết sang và giữ đường dẫn qua 301.
   - Ảnh, video, PDF tài liệu và ví dụ khách hàng thật do ALTIMA cung cấp. Trước khi có thì dùng chỗ giữ chỗ.
3. **Bản dịch, chính sách bảo mật và thời hạn lưu**
   - Claude dịch máy chữ giao diện và trang "Tokutei là gì?" sang 5 ngôn ngữ, sau đó nhân viên bản xứ của ALTIMA đọc soát (nhất là tiếng Myanmar) trước khi ra mắt.
   - Chính sách bảo mật: Claude soạn nháp, bên pháp lý của ALTIMA duyệt.
   - Hồ sơ trong hàng chờ bị **từ chối** hoặc đánh dấu **trùng** tự xóa hẳn (cả tệp ảnh / CV) sau **6 tháng** tính từ lúc xử lý. Chính sách bảo mật phải ghi đúng thời hạn này.
4. **Quyền với hàng "Chờ duyệt"**
   - Chủ, Admin và Quản lý thấy và xử lý toàn bộ hàng chờ.
   - Bộ phận sales thấy và xử lý mục liên hệ / yêu cầu tài liệu của doanh nghiệp.
   - Người bấm duyệt hồ sơ ứng viên trở thành người phụ trách tuyển dụng (`recruiter_staff_id`) của PERSON mới.
   - Giai đoạn này không chia hồ sơ theo ngôn ngữ. Màn hình cảm ơn ghi "nhân viên ALTIMA sẽ liên hệ".

## 6. Phần để người xây dựng tự quyết

- Tên chính xác các cột và bảng mới, theo quy ước đặt tên tiếng Việt không dấu của repo.
- Cách cache, thời gian cache, cấu trúc thư mục của site công khai.
- Chi tiết bố cục trang chi tiết việc làm và trang "Tokutei là gì?" (theo phong cách trang tìm việc).
- Cách triển khai site công khai (cùng máy chủ với ALTIMA ONE sau Caddy, hay máy chủ khác).
