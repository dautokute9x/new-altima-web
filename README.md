# new-altima-web

Nâng cấp hệ thống web ALTIMA theo mô hình 3 khối:

- **ALTIMA**: site công ty (doanh nghiệp), thay site Webflow altima-co.com.
- **ALTIMA CAREER**: site tuyển dụng cho ứng viên, 5 ngôn ngữ (vi / id / my / en / ja). Tên này thay ALTIMA CONNECT.
- **ALTIMA ONE**: hệ thống quản lý nội bộ, đã có ở repo `dautokute9x/hr-tokutei-web`.

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [Bản thiết kế (đã duyệt)](docs/superpowers/specs/2026-11-30-altima-career-design.md) | Mục đích, phạm vi, các cách đã cân nhắc, quyết định |
| [Kế hoạch 1/2: phần ALTIMA ONE](docs/superpowers/plans/2026-11-30-altima-one-public-intake.md) | API công khai, hàng "Chờ duyệt", đăng tin công khai, tin tức. **Thực hiện trong repo `hr-tokutei-web`**, các đường dẫn file trong kế hoạch là của repo đó |
| [Kế hoạch 2/2: site công khai](docs/superpowers/plans/2026-12-01-public-site.md) | Site công ty Hướng B + ALTIMA CAREER 5 ngôn ngữ, xây trong repo này. Kế hoạch 1 đã xong và đã merge vào `main` của `hr-tokutei-web` |

## Mẫu giao diện

Các file trong `design/mockups/` là mã nguồn của canvas thiết kế. Xem trực tiếp tại canvas trên claude.ai: https://claude.ai/artifact/X7nwYiFgBjzkJia2U1Y6Pr (link riêng tư, người khác chỉ mở được khi chủ canvas chia sẻ).

| File | Nội dung | Trạng thái |
|---|---|---|
| `Corporate-B.dc.html` | Site công ty, Hướng B: ấm áp, hai lối vào | **Đã chọn** |
| `Main.dc.html` | Site công ty, Hướng A: chuyên nghiệp, tin cậy | Không chọn, giữ để tham khảo |
| `Career-Search.dc.html` | ALTIMA CAREER: trang tìm việc | Dùng làm cơ sở |
| `Career-Apply.dc.html` | Form ứng tuyển 3 bước trên điện thoại | **Đã duyệt** |

Các file `.dc.html` cần runtime của canvas (`support.js`), nên mở thẳng trong trình duyệt sẽ không hiển thị đúng.
