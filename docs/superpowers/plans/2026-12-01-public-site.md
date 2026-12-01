# Site công khai ALTIMA + ALTIMA CAREER — Kế hoạch triển khai (Kế hoạch 2/2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây trong repo này một máy chủ Node phục vụ hai site:
- site công ty `altima-co.com` (tiếng Nhật, Hướng B), thay Webflow;
- ALTIMA CAREER `career.altima-co.com` (vi / id / my / en / ja): tìm việc, chi tiết việc, form ứng tuyển 3 bước, đăng ký CV.

Mọi dữ liệu đi qua API công khai của ALTIMA ONE.

**Architecture:**
- Một tiến trình Node, chọn site theo header `Host`. Render HTML phía máy chủ bằng template literal, có hàm `esc()` bắt buộc.
- `src/one.js` là chỗ duy nhất gọi ALTIMA ONE (khóa API nằm ở máy chủ, trình duyệt không bao giờ gọi ONE). Danh sách việc làm và tin tức lưu cache trong bộ nhớ.
- Form gửi về chính site công khai. Site đọc form bằng `Request.formData()` có sẵn của Node, kiểm tra rồi chuyển sang `POST /api/public/submissions`.

**Tech Stack:** Node.js ≥ 24.15, ESM, `node:test`. **Không có thư viện runtime nào.** Không framework, không bundler.

**Spec:** `docs/superpowers/specs/2026-11-30-altima-career-design.md` (bản mới nhất, §5.1 là hợp đồng API đã giao). Mẫu giao diện: `design/mockups/` (Corporate-B, Career-Search, Career-Apply).

## Global Constraints

- **Hợp đồng ALTIMA ONE** (đã chạy ở `hr-tokutei-web` `main`):
  - `GET /api/public/jobs?lang=` → `{ ok, value: [{ ma, tieu_de, mo_ta, linh_vuc, tinh_thanh, luong, tieng_nhat, tu_cach, nhan_ung_vien, ky_tuc_xa }] }`
  - `GET /api/public/news` → `{ ok, value: [{ ma, tieu_de, ngay, loai, noi_dung, anh_link, duong_dan_cu }] }`
  - `POST /api/public/submissions` → `{ ok, value: { ma, duplicate } }`. Lỗi dữ liệu: `400 { ok:false, error:'VALIDATION|{"field":…,"code":…}' }`.
  - Header `Authorization: Bearer <PUBLIC_API_KEY>`. Giới hạn chung: 600 GET/phút, 60 POST/phút cho cả site.
- **Payload gửi hồ sơ:**
  - Mọi loại: `submission_id` (`[A-Za-z0-9-]{1,64}`), `loai` ∈ `ung_tuyen` / `dang_ky_cv` / `lien_he` / `tai_lieu`, `ngon_ngu` ∈ `vi` / `id` / `my` / `en` / `ja`, `dong_y: true`.
  - Ứng viên: `ho_ten_latin` (≤100), `ngay_sinh` (yyyy-MM-dd, 15–60 tuổi), `quoc_tich` ∈ `VN` / `ID` / `MM` / `PH`, `so_dien_thoai` (≤30), `email` (không bắt buộc), `tieng_nhat` ∈ `N5`…`N1` / `none`, `noi_o` ∈ `trong_nhat` / `ngoai_nhat`, `tu_cach_hien_tai` ∈ `tts` / `tokutei1` / `du_hoc` / `khac` / `''`, `da_do_ky_nang` và `xong_tts` là boolean thật, `kinh_nghiem` (≤1000), `job_ma` (bắt buộc khi `ung_tuyen`).
  - Tệp: `anh` bắt buộc, jpg/png ≤ **3 MB**; `cv` không bắt buộc, pdf/jpg/png ≤ **7 MB**. Dạng `{ name, mime, base64 }`.
  - Doanh nghiệp: `ten_cong_ty` (≤200), `nguoi_lien_he` (≤100), `email` (bắt buộc), `dien_thoai` (≤30), `tinh_thanh` (đúng tên 都道府県, ví dụ `東京都`), `nganh` (≤100), `da_tuyen_nn` (boolean), `noi_dung` (≤2000, bắt buộc với `lien_he`).
- Biến môi trường:
  - `ONE_API_URL`, `PUBLIC_API_KEY`.
  - `CORP_HOST` (mặc định `altima-co.com`; `www.` chuyển 301 về đây), `CAREER_HOST` (mặc định `career.altima-co.com`).
  - `PORT` (4000), `HOST` (127.0.0.1), `TRUST_PROXY`.
- **Mọi nội dung động** (dữ liệu từ ONE, tham số URL, giá trị form trả lại) đi qua `esc()`. Không có `<script>` inline. CSP `default-src 'self'; img-src 'self' https:; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; form-action 'self'; frame-ancestors 'none'`.
- `anh_link` chỉ được đưa vào `<img src>` khi bắt đầu bằng `https://`.
- Mỗi trang có `<html lang>` đúng ngôn ngữ.
  - CAREER: có `hreflang` cho 5 ngôn ngữ cộng `x-default` (= vi).
  - Trang chi tiết việc làm ở `id` / `my` / `en`: `canonical` trỏ về bản `ja` (spec 5.6-1).
- Bản dịch máy (`id`, `my`, `en`, và tiếng Nhật của CAREER) có dòng đầu file `// REVIEW: bản dịch máy — nhân viên bản xứ đọc soát trước khi ra mắt`.
- Màu sắc và font lấy từ mẫu:
  - Site công ty: xanh `#22372f`, vàng `#f0b44c`, nền `#fbfaf7`, Noto Sans JP + Inter.
  - CAREER: xanh dương `#1e5a8c`, vàng `#f0b44c`, nền `#f4f7fb`, Be Vietnam Pro.
  - Vùng bấm tối thiểu 44 px. Ô nhập có `<label>`. Dùng tốt ở khổ 390 px.
- Lệnh test: `node --test` (script `npm test`).

## Review Focus

1. **ALTIMA ONE không trả lời hoặc trả 5xx.**
   - Trang việc làm và tin tức vẫn hiện bản cache cũ (tối đa 24 giờ).
   - Chưa có cache thì trang vẫn trả 200 với thông báo "tạm thời không tải được", không bao giờ để lộ stack trace.
   - Gửi form lúc ONE lỗi: hiện lại form với lỗi chung, giữ nguyên các giá trị đã nhập.
   - *Test ở Task 2 và Task 5.*
2. **Ứng viên bấm "Gửi" hai lần, hoặc tải lại trang sau khi gửi.**
   - `submission_id` sinh lúc render form và nằm trong ô ẩn, nên ONE trả cùng `ma`.
   - Sau khi gửi xong chuyển hướng 303 sang trang cảm ơn (Post/Redirect/Get).
   - *Test ở Task 5.*
3. **Tên tiếng Việt có dấu, chữ Myanmar, ký tự `<script>` trong tin tức hoặc tiêu đề việc làm.**
   - Hiển thị đúng UTF-8 và luôn được escape.
   - *Test ở Task 3, Task 4 và Task 6.*
4. **Ảnh lớn hơn 3 MB, CV 8 MB, ảnh thật ra là PDF.**
   - Bị chặn ngay ở site công khai với thông báo theo ngôn ngữ của trang, không gửi sang ONE.
   - Body lớn hơn 12 MB bị cắt ở mức đọc request.
   - *Test ở Task 5.*
5. **Bot spam form.**
   - Ô bẫy (honeypot `website`) có giá trị → trả trang cảm ơn giả, không gửi sang ONE.
   - Quá 5 lần gửi / 10 phút / IP → 429 kèm trang lỗi theo ngôn ngữ.
   - *Test ở Task 5.*

---

### Task 1: Khung máy chủ, chọn site theo Host, file tĩnh, header bảo mật

**Files:**
- Create: `package.json` (`"type": "module"`, `engines.node >= 24.15`, scripts `start` / `test`), `.nvmrc`, `.gitignore`
- Create: `src/app.js`, `src/server.js` (đọc biến môi trường rồi `listen`)
- Create: `public/` (file tĩnh dùng chung), `public/corp/`, `public/career/`
- Test: `test/app.test.js`

**Interfaces:**
- Produces:
  - `createApp({ one, corpHost, careerHost, trustProxy, now }) -> http.Server`. `one` là client của Task 2, test truyền client giả vào.
  - Bên trong có bảng route theo site: `routes.corp`, `routes.career`, mỗi mục là `[method, pattern, handler(req, res, params)]`. Các task sau thêm mục vào hai bảng này.
  - `send(res, status, html, headers?)` và `notFound(res, site, lang)` trong `src/http.js`.
  - `clientIp(req, trustProxy)` (lấy địa chỉ cuối trong `X-Forwarded-For` khi `TRUST_PROXY=1`).

- [ ] **Step 1: Viết test lỗi trước**
  - `test('routes by Host: corp, career, www→301, unknown host→404')`:
    - `Host: altima-co.com` `/` → 200.
    - `Host: www.altima-co.com` `/x?y=1` → 301 `Location: https://altima-co.com/x?y=1`.
    - `Host: career.altima-co.com` `/` → 302 tới `/vi/`, hoặc tới ngôn ngữ khớp `Accept-Language` (`id`, `my`, `en`, `ja`).
    - Host lạ → 404.
  - `test('security headers on every response')`: có CSP đúng chuỗi trong Global Constraints, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security`.
  - `test('static files are served from public/ without path traversal')`: `/../package.json` → 404; `/assets/career.css` → 200 `text/css`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implement.** Dùng `node:http` và `node:fs`. Kiểm tra đường dẫn file tĩnh nằm trong thư mục `public/` giống `isPathInside` của ALTIMA ONE.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat: host-routed server skeleton with security headers`

### Task 2: Client ALTIMA ONE có cache và dự phòng

**Files:**
- Create: `src/one.js`
- Test: `test/one.test.js` (dựng một server ONE giả bằng `node:http` ngay trong test)

**Interfaces:**
- Produces:
  - `createOne({ baseUrl, apiKey, ttlMs = 60_000, staleMs = 86_400_000, fetchImpl = fetch, now = Date.now })`, trả về:
    - `jobs(lang) -> Promise<{ items: Job[], stale: boolean, unavailable: boolean }>`
    - `news() -> Promise<{ items: News[], stale, unavailable }>`
    - `submit(payload) -> Promise<{ ok: true, ma, duplicate } | { ok: false, field?, code?, status }>`
  - Lỗi `VALIDATION|{json}` được tách thành `field` và `code`. Lỗi mạng hoặc 5xx → `{ ok:false, status: 503 }`. 429 → `{ ok:false, status: 429 }`.
  - Timeout 8 giây cho GET, 30 giây cho POST (`AbortSignal.timeout`).

- [ ] **Step 1: Viết test lỗi trước**
  - `test('jobs are cached for ttl and refetched after')`: đếm số lần ONE giả bị gọi.
  - `test('when ONE fails, stale cache is returned up to 24h, then unavailable')`.
  - `test('submit maps VALIDATION|… to field/code and never throws')`.
  - `test('apiKey is sent as Bearer and never appears in returned objects')`.
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3: Implement.** Mỗi `lang` có cache riêng. Khi nhiều request cùng hết hạn cache, chỉ gọi ONE một lần cho mỗi khóa.
- [ ] **Step 4:** Chạy → PASS.
- [ ] **Step 5: Commit** `feat: ALTIMA ONE client with cache and stale fallback`

### Task 3: Escape HTML, bộ dịch 5 ngôn ngữ, khung trang và CSS gốc

**Files:**
- Create: `src/html.js` (`esc`, `attrs`, `page({ site, lang, title, description, canonical, alternates, body })`)
- Create: `src/i18n/vi.js`, `id.js`, `my.js`, `en.js`, `ja.js` (CAREER), `src/i18n/index.js` (`t(lang, key, vars)`)
- Create: `src/views/career-layout.js`, `src/views/corp-layout.js` (header, footer, chọn ngôn ngữ)
- Create: `public/assets/career.css`, `public/assets/corp.css` (token màu và font như Global Constraints; layout lấy từ mẫu Career-Search và Corporate-B)
- Test: `test/html.test.js`, `test/i18n.test.js`

**Interfaces:**
- Produces:
  - `esc(value: unknown) -> string`: escape `& < > " '`; `null` / `undefined` → `''`.
  - `t(lang, key, vars?) -> string`. Khóa không có trong ngôn ngữ đó thì dùng bản `vi`. Khóa không có ở đâu cả thì ném lỗi trong test, còn khi chạy thật thì trả về chính khóa.
  - `LANGS = ['vi', 'id', 'my', 'en', 'ja']`.
  - `src/urls.js`: `configureUrls({ corpBase, careerBase })`, `corpUrl(path)`, `careerUrl(path)`. Mọi link giữa hai site (và link tuyệt đối trong sitemap, canonical, hreflang) đi qua hai hàm này. Bản thật: `corpBase = 'https://' + CORP_HOST`, `careerBase = 'https://' + CAREER_HOST`. Bản demo tĩnh (Task 9): `corpBase = ''`, `careerBase = '/career'`.
  - `careerLayout({ lang, path, title, body, canonical? })`: header có logo ALTIMA CAREER, menu (Tìm việc → `/{lang}/`, Đăng ký CV → `/{lang}/apply`, Tokutei là gì? → `/{lang}/tokutei`, Liên hệ → `https://{CORP_HOST}/contact`) và bộ chọn ngôn ngữ dạng link `/{lang}{rest}`. Footer có link chính sách bảo mật và site công ty.
  - `corpLayout({ path, title, body })`: header và footer theo mẫu Corporate-B. Footer có 2 văn phòng và 3 số giấy phép đúng như spec §3.

- [ ] **Step 1: Viết test lỗi trước**
  - `test('esc escapes all five characters and handles null')`
  - `test('all five CAREER dictionaries have identical keys and no empty values')`
  - `test('non-vi/ja dictionaries carry the REVIEW header line')`
  - `test('page() sets html lang, title, canonical and hreflang alternates incl. x-default=vi')`
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3: Implement.**
  - Viết bản `vi` trước. `id`, `my`, `en`, `ja` là bản dịch máy, có dòng REVIEW ở đầu file.
  - CSS viết tay, không dùng framework.
- [ ] **Step 4:** Chạy → PASS.
- [ ] **Step 5: Commit** `feat: escaping, five-language dictionaries, page layouts and base styles`

### Task 4: ALTIMA CAREER — tìm việc, chi tiết việc, Tokutei là gì, chính sách bảo mật

**Files:**
- Create: `src/regions.js` (47 都道府県 → 8 vùng: 北海道・東北・関東・中部・近畿・中国・四国・九州沖縄; tên vùng theo 5 ngôn ngữ nằm trong i18n)
- Create: `src/career/pages.js` (handler), `src/views/career-jobs.js`, `src/views/career-job.js`, `src/views/career-static.js`
- Create: `src/content/tokutei.{vi,id,my,en,ja}.js`, `src/content/privacy.{vi,id,my,en,ja}.js` (nội dung bản nháp, có dòng REVIEW, chính sách bảo mật có thêm dòng "BẢN NHÁP — chờ pháp lý duyệt")
- Modify: `src/app.js` (đăng ký route)
- Test: `test/career-pages.test.js`

**Interfaces:**
- Consumes: `one.jobs(lang)`, `careerLayout`, `t`, `esc`.
- Produces routes trên site CAREER:
  - `GET /{lang}/`: danh sách việc làm, có bộ lọc qua query `q`, `linh_vuc`, `vung`, `nhan` (`trong_nhat` / `ngoai_nhat`), `jlpt` (`N4` / `N3` / `N2`), `ktx=1`.
    - Lọc làm ở máy chủ trên kết quả cache.
    - `q` so không phân biệt hoa thường và dấu, trên `tieu_de` + `mo_ta` + `linh_vuc`.
    - `nhan` khớp khi job có `ca_hai` hoặc trùng giá trị.
    - `jlpt` khớp khi nhãn `tieng_nhat` của job chứa mức đó hoặc mức thấp hơn.
  - `GET /{lang}/jobs/{ma}`: chi tiết việc làm. Không tìm thấy → 404 theo ngôn ngữ.
    - Ở `id` / `my` / `en` có `canonical` về `/ja/jobs/{ma}` và nút "Dịch tự động" mở `https://translate.google.com/translate?sl=ja&tl={lang}&u=<url trang ja>` trong tab mới (`rel="noopener"`).
  - `GET /{lang}/tokutei`, `GET /{lang}/privacy`.
- Bố cục trang danh sách theo mẫu Career-Search:
  - Thanh tìm kiếm, cột lọc, thẻ việc làm có nút "Ứng tuyển" (`/{lang}/apply?job={ma}`).
  - Khung "Chưa thấy việc phù hợp? Đăng ký CV" (`/{lang}/apply`).
  - Khi `unavailable`: hiện thông báo theo ngôn ngữ. Khi `stale`: hiện bình thường.

- [ ] **Step 1: Viết test lỗi trước** (dùng `createApp` với `one` giả):
  - `test('job list renders jobs from ONE, escaped, in the requested language')`. Một job có `tieu_de: '<script>x</script>'` phải hiện dạng `&lt;script&gt;`.
  - `test('filters: region, field, keyword without diacritics, nhan with ca_hai, jlpt, dormitory')`
  - `test('job detail: 404 for unknown ma; id/my/en canonical points to /ja/jobs/{ma}; vi/ja canonical to itself')`
  - `test('ONE unavailable: list page is 200 with the unavailable notice')`
  - `test('unknown lang segment → 404; /{lang} without trailing slash → 301 to /{lang}/')`
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Chạy → PASS.
- [ ] **Step 5: Commit** `feat(career): job search, job detail, tokutei and privacy pages`

### Task 5: ALTIMA CAREER — form ứng tuyển / đăng ký CV và gửi hồ sơ

**Files:**
- Create: `src/forms.js` (đọc body, giới hạn kích thước, honeypot, giới hạn theo IP, file → base64, kiểm tra magic bytes)
- Create: `src/career/apply.js`, `src/views/career-apply.js`, `src/views/career-thanks.js`
- Create: `public/assets/apply.js` (chỉ để chuyển giữa 3 bước; không có JS thì vẫn gửi được vì cả 3 phần hiện trên cùng một trang)
- Modify: `src/app.js`
- Test: `test/career-apply.test.js`

**Interfaces:**
- Consumes: `one.submit`, `one.jobs`.
- Produces:
  - `readForm(req, { maxBytes = 12 * 1024 * 1024 }) -> Promise<FormData>`, đọc bằng `new Request('http://x', { method:'POST', headers, body: Readable.toWeb(req), duplex:'half' }).formData()`. Body vượt giới hạn → lỗi `413`.
  - `fileToPayload(file: File, { max, types }) -> { name, mime, base64 } | { error: 'fileSize' | 'fileType' }`, kiểm tra magic bytes của PDF / JPEG / PNG giống `FILE_TYPES` của ONE.
  - `rateLimit(key, max = 5, windowMs = 600_000) -> boolean`, lưu trong bộ nhớ, tự dọn khóa cũ.
- Routes:
  - `GET /{lang}/apply[?job={ma}]`: form 3 bước theo mẫu Career-Apply (đã duyệt).
    - `submission_id = crypto.randomUUID()` trong ô ẩn.
    - Có `job` thì đầu form hiện tên việc, `loai = ung_tuyen`. Không có thì `loai = dang_ky_cv`.
    - Ô `website` ẩn khỏi người dùng (CSS, `tabindex="-1"`, `autocomplete="off"`) làm bẫy bot.
    - Ô đồng ý bắt buộc, có link tới `/{lang}/privacy`.
  - `POST /{lang}/apply`:
    1. Kiểm tra giới hạn theo IP.
    2. Kiểm tra honeypot.
    3. Kiểm tra các trường ở phía site, cùng quy tắc với ONE, lỗi hiển thị theo ngôn ngữ.
    4. Kiểm tra tệp.
    5. Gọi `one.submit`.
    6. Thành công → 303 tới `/{lang}/thanks?ma={ma}`.
    7. ONE trả `field` / `code` → hiện lại form với lỗi đúng ô, giữ các giá trị đã nhập (trừ tệp).
    8. ONE 503 hoặc 429 → hiện lại form với lỗi chung.
  - `GET /{lang}/thanks?ma=`: "Đã nhận hồ sơ", hiện mã hồ sơ (`esc`), câu "Nhân viên ALTIMA sẽ liên hệ" (đúng câu đã duyệt).

- [ ] **Step 1: Viết test lỗi trước** (multipart dựng bằng `FormData` + `fetch` tới app thật):
  - `test('apply form renders 3 fieldsets, hidden submission_id, honeypot and consent link')`
  - `test('valid submission is forwarded with exact payload types and redirects 303 to thanks')`. Kiểm tra payload ONE giả nhận được: `da_do_ky_nang === false` (boolean), `dong_y === true`, `ngon_ngu === lang`, `anh.base64` giải mã ra đúng byte.
  - `test('same submission_id twice → same ma (duplicate:true) → same thanks page')`
  - `test('photo 3 MB + 1 byte → fileSize error in the page language, ONE not called')`
  - `test('PDF bytes uploaded as photo → fileType error')`
  - `test('honeypot filled → thanks page, ONE not called')`
  - `test('6th submission in 10 min from one IP → 429 page')`
  - `test('ONE VALIDATION on ngay_sinh → form re-rendered with error on ngay_sinh and values kept')`
  - `test('ONE down → generic error, values kept, status 503')`
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Chạy → PASS.
- [ ] **Step 5: Commit** `feat(career): application and CV registration with safe forwarding to ALTIMA ONE`

### Task 6: Site công ty (Hướng B) — các trang, tin tức, form liên hệ và yêu cầu tài liệu

**Files:**
- Create: `src/corp/pages.js`, `src/views/corp-*.js` (home, service, support, about, news-list, news-item, contact, request-documents, thanks, privacy)
- Create: `src/content/corp.ja.js` (chữ tiếng Nhật lấy từ site cũ và mẫu Corporate-B; ảnh là khung giữ chỗ `[写真]`)
- Create: `src/prefectures.js` (47 tên 都道府県, đúng như danh sách `PREFECTURES` của ONE)
- Create: `public/downloads/.gitkeep`
- Modify: `src/app.js`
- Test: `test/corp-pages.test.js`

**Interfaces:**
- Consumes: `one.news()`, `one.submit`, `readForm`, `rateLimit`, `corpLayout`, `esc`.
- Produces routes trên site công ty:
  - `GET /`: trang chủ theo mẫu Corporate-B. Hai thẻ lối vào (doanh nghiệp → `/service`; ứng viên → `https://{CAREER_HOST}/vi/`), số liệu 1,200+ / 500+ / 4, 3 dịch vụ, 3 tin mới nhất, CTA.
  - `GET /service`, `GET /support`, `GET /about`: nội dung từ site cũ.
  - `GET /news` (lọc `?loai=`), `GET /news/{ma}`: nội dung xuống dòng giữ nguyên, ảnh chỉ khi `anh_link` bắt đầu bằng `https://`.
  - `GET|POST /contact` (`loai = lien_he`), `GET|POST /request-documents` (`loai = tai_lieu`):
    - Các trường: 企業名, 事業種, ご担当者名, メール, 電話, 都道府県 (select 47 tỉnh), 外国人雇用経験 (はい/いいえ → boolean), お問い合わせ内容 (bắt buộc với contact), đồng ý chính sách.
    - Cùng honeypot, giới hạn theo IP, `submission_id` và Post/Redirect/Get như Task 5.
    - Trang cảm ơn của `/request-documents` có link tải `/downloads/altima-company-profile.pdf` nếu file này tồn tại. Không có file thì hiện câu "担当者より資料をお送りします".
  - `GET /privacy` (tiếng Nhật, bản nháp chờ pháp lý duyệt).

- [ ] **Step 1: Viết test lỗi trước**
  - `test('home renders both entry cards, CAREER link uses CAREER_HOST, latest 3 news escaped')`
  - `test('news item: line breaks kept, javascript:/http: anh_link not rendered as img')`
  - `test('contact: valid post forwards lien_he payload with exact types and tinh_thanh from select; 303 to thanks')`
  - `test('request-documents thanks shows the PDF link only if the file exists')`
  - `test('tinh_thanh not in the 47 → field error, ONE not called')`
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Chạy → PASS.
- [ ] **Step 5: Commit** `feat(corp): corporate site (direction B), news and contact forms`

### Task 7: Chuyển hướng 301 từ Webflow, sitemap, robots

**Files:**
- Create: `src/redirects.js`, `src/seo.js`
- Modify: `src/app.js`
- Test: `test/seo.test.js`

**Interfaces:**
- Consumes: `one.news()` (`duong_dan_cu`), `one.jobs('ja')`.
- Produces:
  - Chuyển hướng 301 trên site công ty:
    - `/about-altima/about-us` → `/about`
    - `/business/service` → `/service`
    - `/business/support-service` → `/support`
    - `/news-info/news` → `/news`
    - `/new-service-announcement/service-1` → `/service`
    - Đường dẫn khớp `duong_dan_cu` của một tin → `/news/{ma}`
  - `/contact` và `/request-documents` giữ nguyên đường dẫn.
  - `GET /sitemap.xml` cho từng site:
    - Site công ty: các trang tĩnh + mọi `/news/{ma}`.
    - CAREER: trang chủ, tokutei, privacy cho 5 ngôn ngữ, cộng `/{lang}/jobs/{ma}` cho `vi` và `ja`.
  - `GET /robots.txt` cho từng site, trỏ tới sitemap.

- [ ] **Step 1: Viết test lỗi trước**
  - `test('every legacy Webflow path redirects 301 to its new page')`
  - `test('news duong_dan_cu redirects 301 to /news/{ma}')`
  - `test('sitemaps list the expected URLs with absolute https origins')`
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Chạy → PASS.
- [ ] **Step 5: Commit** `feat: legacy redirects, sitemaps and robots`

### Task 8: Triển khai và tài liệu

**Files:**
- Create: `Dockerfile` (node:24-alpine, chạy bằng user `node`, `npm ci --omit=dev`), `compose.yml` (cổng `127.0.0.1:4000`), `deploy/Caddyfile.example` (`altima-co.com`, `www.altima-co.com`, `career.altima-co.com` → `127.0.0.1:4000`), `.env.example`
- Modify: `README.md` (cách chạy, biến môi trường, ghi chú `PUBLIC_API_KEY` phải trùng với ALTIMA ONE, danh sách việc phía ALTIMA còn phải làm trước khi ra mắt: đọc soát bản dịch, pháp lý duyệt chính sách bảo mật, ảnh thật, PDF tài liệu, nhập tin tức cũ)
- Test: `test/app.test.js` (thêm một test chạy `node src/server.js` với biến môi trường giả rồi gọi `/` trả 200)

- [ ] **Step 1:** Viết test khởi động.
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3:** Viết các file triển khai và README.
- [ ] **Step 4:** `npm test` → PASS. `docker build .` nếu môi trường có Docker; không có thì ghi rõ là chưa chạy.
- [ ] **Step 5: Commit** `chore: deployment files and README`

### Task 9: Bản demo tĩnh để thử trên Netlify

**Files:**
- Create: `src/demo-data.js` (6 việc làm mẫu ở nhiều ngành / vùng / mức tiếng Nhật, có cả `ca_hai` và ký túc xá; 3 tin tức mẫu, 1 tin có `anh_link` https; tất cả ghi rõ là dữ liệu mẫu)
- Create: `scripts/build-demo.mjs` → thư mục `dist-demo/`
- Create: `public/assets/demo.js` (chỉ được chép vào bản demo)
- Create: `netlify.toml` (`command = "npm run build:demo"`, `publish = "dist-demo"`, `NODE_VERSION = "24.15.0"`), `downloads/ALTIMA_Web_Netlify_Demo.zip`
- Modify: `package.json` (script `build:demo`), `README.md` (cách thử demo)
- Test: `test/demo.test.js`

**Interfaces:**
- Consumes: `createApp` với client ONE giả đọc `src/demo-data.js`; `configureUrls({ corpBase: '', careerBase: '/career' })`.
- Produces: `buildDemo(outDir) -> { pages: number }`.
  - Gọi `createApp` trong bộ nhớ, lấy HTML của mọi trang GET của cả hai site:
    - site công ty ở `/` (trang chủ, service, support, about, news, mỗi tin, contact, request-documents, privacy);
    - ALTIMA CAREER ở `/career/{lang}/` cho 5 ngôn ngữ (danh sách việc, mỗi việc, apply, apply?job=… cho từng việc, tokutei, privacy).
  - Mỗi trang ghi thành `…/index.html`. Riêng `apply?job=MA` ghi thành `/career/{lang}/apply/MA/index.html`; link "Ứng tuyển" trong bản demo trỏ tới đường dẫn này.
  - Trang danh sách việc làm trong demo lọc bằng JS trên trình duyệt (`demo.js` đọc các thuộc tính `data-*` trên từng thẻ việc), vì demo không có máy chủ để nhận query.
  - Mọi form có `data-demo`. `demo.js` chặn submit và kiểm tra trên trình duyệt các ô bắt buộc, ảnh (jpg/png, ≤ 3 MB), CV (pdf/jpg/png, ≤ 7 MB) và ô đồng ý, với thông báo lỗi theo ngôn ngữ của trang. Hợp lệ thì chuyển sang trang cảm ơn với mã `DEMO-xxxx`. Không gửi gì ra ngoài.
  - Mỗi trang có dải "BẢN DEMO — dữ liệu mẫu, không gửi hồ sơ thật" (dịch 5 ngôn ngữ; site công ty tiếng Nhật).
  - Chép `public/` (kèm `demo.js`) và `_redirects` của Netlify cho các link Webflow cũ (Task 7).
- CSP của bản demo do Netlify phục vụ: thêm `_headers` với cùng CSP như bản thật.

- [ ] **Step 1: Viết test lỗi trước**
  - `test('buildDemo writes every page of both sites with relative links only')`: không còn `https://altima-co.com` hay `https://career.altima-co.com` trong link điều hướng; mọi `href` nội bộ đều trỏ tới file tồn tại trong `dist-demo`.
  - `test('every demo page shows the demo ribbon and every form carries data-demo')`
  - `test('_redirects lists the legacy Webflow paths')`
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3: Implement.** Đóng gói `dist-demo` thành `downloads/ALTIMA_Web_Netlify_Demo.zip`.
- [ ] **Step 4:** Chạy → PASS. Mở `dist-demo` bằng một server tĩnh và Playwright: không có lỗi JS, không cuộn ngang ở 390 px, form demo hiện lỗi khi thiếu ảnh và chuyển sang trang cảm ơn khi đủ.
- [ ] **Step 5: Commit** `feat: static Netlify demo of both sites with sample data`

---

## Handoff / ghi chú cho người thực hiện

- **Nội dung còn chờ ALTIMA cung cấp, để khung giữ chỗ:** ảnh và video thật, PDF tài liệu, ví dụ khách hàng, tin tức cũ (nhập trong ALTIMA ONE → Tin tức, ghi `duong_dan_cu` để link cũ chuyển hướng đúng).
- **Chính sách bảo mật** phải ghi đúng thời hạn: hồ sơ bị từ chối hoặc trùng xóa sau 183 ngày, nhưng bản sao lưu nội bộ có thể giữ thêm tới 12 tháng. Không được hứa "xóa sau 6 tháng".
- **Giới hạn gửi của ONE (60 lần/phút) dùng chung cho mọi khách**, nên giới hạn theo IP ở Task 5 là lớp chặn chính. Cache ở Task 2 giúp không chạm giới hạn 600 GET/phút.
- **Ngoài phạm vi kế hoạch này:**
  - tài khoản ứng viên;
  - gửi email thông báo;
  - bản tiếng Anh của site công ty;
  - trang tìm việc lấy dữ liệu bằng JS phía trình duyệt;
  - captcha (thêm sau nếu honeypot và giới hạn theo IP không đủ).
