# ALTIMA ONE: API công khai, hàng chờ duyệt và tin tức — Kế hoạch triển khai (Kế hoạch 1/2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm vào ALTIMA ONE ba phần:
- một API công khai hẹp cho site công khai,
- hàng "Chờ duyệt" để nhân viên biến hồ sơ từ web thành ứng viên, tiến cử hoặc công ty mà không gõ lại,
- màn hình đăng tin tức.

**Architecture:**
- Hai file nghiệp vụ mới chạy trong VM như các file cũ:
  - `src/domain/Public.js`: chỉ đọc việc làm và tin đã công khai, ghi hồ sơ vào bảng `INTAKE`.
  - `src/domain/Intake.js`: duyệt hoặc từ chối, theo phân quyền có sẵn.
- `Engine.publicCall` chạy với danh tính `system` và chỉ nhận một allowlist riêng.
- `http.js` mở `/api/public/*`. Đường này chỉ hoạt động khi có biến `PUBLIC_API_KEY`, và chỉ máy chủ của site công khai gọi tới.

**Tech Stack:** Node.js ≥ 24.15, SQLite, `node:test`, jsdom (UI test). Không thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-11-30-altima-career-design.md`

**Kế hoạch 2 (sau):** site công khai (site công ty Hướng B + ALTIMA CAREER 5 ngôn ngữ) ở repo mới, gọi API của kế hoạch này.

## Global Constraints

- `SCHEMA_VERSION` lên **38**. Cột mới chỉ nối vào cuối danh sách cột của bảng, giống cách các bản trước đã làm.
- API công khai **không bao giờ** trả về: tên công ty, `company_id`, dữ liệu PERSON / APPLICATION, tệp, hay id nội bộ của nhân viên.
- Không có `PUBLIC_API_KEY` (hoặc ngắn hơn 32 ký tự) thì mọi `/api/public/*` trả **404**.
- Tệp từ web:
  - Ảnh: JPG/PNG, tối đa **3 MB**.
  - CV: PDF/JPG/PNG, tối đa **7 MB**.
  - Kiểm tra theo `FILE_TYPES` (magic bytes) có sẵn. Tổng dữ liệu nằm dưới giới hạn body 15 MB hiện có, nên không đổi `LIMIT`.
- Hồ sơ `INTAKE` có trạng thái `tu_choi` hoặc `trung` bị xóa hẳn (cả byte tệp) sau **183 ngày** tính từ `xu_ly_luc`.
- Quyền:
  - Hồ sơ ứng viên: nhóm mới **`ho_so_web`**. Mặc định `admin` / `quan_ly` = 3, vai trò khác = 0.
  - Liên hệ / tài liệu doanh nghiệp: `cong_ty >= 2`, nên `sales` xử lý được.
  - Tin tức: nhóm mới **`tin_tuc`**. Mặc định `admin` / `quan_ly` = 3.
- Người bấm duyệt hồ sơ ứng viên trở thành `recruiter_staff_id` của PERSON mới. `nguon` = mục danh mục **"ALTIMA CAREER"**, được nạp khi nâng cấp dữ liệu.
- Mọi nhãn giao diện mới có cả trong `vi` và `ja` của `src/ui/I18n.html` (test "dictionaries stay complete" đang kiểm tra điều này).
- Lệnh test: `node --test --test-concurrency=1 tests/native/<file>.test.js`. Toàn bộ test: `npm test`.

## Review Focus

1. **Gửi lại hai lần** (mạng chậm, ứng viên bấm 2 lần): `submission_id` trùng thì trả về đúng `ma` cũ, không tạo `INTAKE` thứ hai. *Test ở Task 2.*
2. **Hai nhân viên cùng duyệt một hồ sơ**: người thứ hai nhận `CONFLICT` (so `sua_luc`), không tạo PERSON thứ hai. *Test ở Task 4.*
3. **Đơn tuyển bị đóng hoặc bị ẩn sau khi ứng viên nộp**: duyệt vẫn tạo PERSON và báo `jobClosed`, nhưng không tạo APPLICATION và không làm hỏng giao dịch. *Test ở Task 4.*
4. **Dữ liệu web bẩn**: tên có dấu tiếng Việt hoặc chữ Myanmar, ngày sinh sai định dạng, trường dài quá, `quoc_tich` ngoài danh sách. Phải trả lỗi `VALIDATION|…` có tên trường, không bao giờ lưu nửa chừng. *Test ở Task 2.*
5. **Nhân viên không có quyền mở link tệp của hồ sơ chờ duyệt**: recruiter không có `ho_so_web` gọi `getFileLink` cho tệp `INTAKE` thì nhận `FORBIDDEN`. *Test ở Task 4.*

---

### Task 1: Cấu trúc dữ liệu v38 và nhóm quyền mới

**Files:**
- Modify: `src/domain/Schema.js` (`SCHEMA_VERSION`, `DATA_TABLES.JOB_ORDER`, thêm `INTAKE`, `NEWS`, hằng `INTAKE_KINDS`, `INTAKE_STATES`, `NEWS_KINDS`)
- Modify: `src/domain/Repo.js` (`TABLE_RULES.JOB_ORDER`, `TABLE_RULES.INTAKE`, `TABLE_RULES.NEWS`)
- Modify: `src/domain/Auth.js` (`PERMS`, `PERM_DEFAULTS`, `TABLE_MODULE`)
- Modify: `src/domain/Setup.js` (nạp danh mục `nguon` "ALTIMA CAREER" khi nâng cấp)
- Modify: `src/ui/I18n.html` (nhãn quyền, nhãn cột)
- Test: `tests/native/intake.test.js` (file mới, dùng `fixture` / `staff` giống `engine.test.js`)

**Interfaces:**
- Produces:
  - `JOB_ORDER` thêm các cột: `cong_khai` ('Y' | ''), `tieu_de_ja`, `tieu_de_vi`, `mo_ta_ja`, `mo_ta_vi`, `luong_hien_thi`, `tieng_nhat_yc` (id LOOKUP `tieng_nhat`), `tu_cach_yc` (id LOOKUP `tu_cach_luu_tru`), `nhan_ung_vien` ('trong_nhat' | 'ngoai_nhat' | 'ca_hai'), `ky_tuc_xa` ('Y' | '').
  - `INTAKE` (prefix `WEB`): `loai` ∈ `INTAKE_KINDS` = ['ung_tuyen', 'dang_ky_cv', 'lien_he', 'tai_lieu'], `trang_thai` ∈ `INTAKE_STATES` = ['moi', 'da_duyet', 'tu_choi', 'trung'], `ngon_ngu` ∈ ['vi', 'id', 'my', 'en', 'ja'], `submission_id`, `job_id`, `du_lieu` (chuỗi JSON), `person_id`, `company_id`, `xu_ly_boi`, `xu_ly_luc`, `ly_do`.
  - `NEWS` (prefix `NW`): `tieu_de`, `ngay` (yyyy-MM-dd), `loai` ∈ `NEWS_KINDS` = ['oshirase', 'media', 'seminar'], `noi_dung`, `anh_link`, `trang_thai` ∈ ['nhap', 'xuat_ban'], `duong_dan_cu`.
  - `TABLE_MODULE.INTAKE = 'ho_so_web'`, `TABLE_MODULE.NEWS = 'tin_tuc'`.

- [ ] **Step 1: Write the failing test** `test('schema 38 adds public job columns, INTAKE, NEWS and the ALTIMA CAREER source')`
  ```js
  assert.equal(f.engine.constants.schema, 38);
  const job = f.call('createRecord', 'JOB_ORDER', { company_id: co.id, vi_tri: 'Kaigo', cong_khai: 'Y', tieu_de_vi: 'Điều dưỡng', nhan_ung_vien: 'ca_hai' });
  assert.equal(job.cong_khai, 'Y');
  assert.ok(f.call('listRecords', 'LOOKUP').some((l) => l.loai === 'nguon' && l.nhan === 'ALTIMA CAREER'));
  ```
  Thêm `test('recruiter cannot read INTAKE or NEWS by default; admin can')`: `callAs(f, recruiter, 'listRecords', 'INTAKE')` ném lỗi `/FORBIDDEN/`, còn admin thì trả về mảng. (Tên cột nhãn của LOOKUP: dùng đúng tên trong `DATA_TABLES.LOOKUP`, sửa test nếu khác `nhan`.)
- [ ] **Step 2:** `node --test --test-concurrency=1 tests/native/intake.test.js` → FAIL (`schema` = 37).
- [ ] **Step 3: Implement.**
  - Thêm cột, bảng, hằng như mục Produces.
  - Quy tắc `TABLE_RULES` theo mẫu của `JOB_ORDER`:
    - `tieu_de_*` ≤ 200 ký tự, `mo_ta_*` ≤ 4000, `luong_hien_thi` ≤ 100.
    - `INTAKE` không có `editable` qua `createRecord` (chỉ `Public.js` và `Intake.js` ghi được).
    - `NEWS` sửa qua `createRecord` / `updateRecord` bình thường. `tieu_de` bắt buộc, ≤ 200 ký tự. `ngay` đúng định dạng ngày.
  - `PERMS` thêm `'ho_so_web'`, `'tin_tuc'`. `PERM_DEFAULTS` không cần sửa: `ALL3_` tự gồm hai nhóm mới, vai trò khác mặc định 0.
  - Nạp LOOKUP `nguon` "ALTIMA CAREER" theo cách `upgradeData_` đang nạp danh mục.
- [ ] **Step 4:** Chạy lại → PASS. Chạy `npm test` → mọi test cũ vẫn PASS (nhất là `ui.test.js`, phần kiểm tra từ điển).
- [ ] **Step 5: Commit** `feat(schema): v38 public job fields, INTAKE, NEWS, ho_so_web/tin_tuc permissions`

### Task 2: Nghiệp vụ công khai (`Public.js`) và `Engine.publicCall`

**Files:**
- Create: `src/domain/Public.js`
- Modify: `src/server/engine.js` (thêm `publicCall`)
- Test: `tests/native/intake.test.js`

**Interfaces:**
- Consumes: bảng và hằng của Task 1, `FILE_TYPES` / `insertMany_` / `withLock_` / `vError_` có sẵn.
- Produces:
  - Trong VM: `const PUBLIC_FNS = ['publicJobs_', 'publicNews_', 'publicSubmit_'];`
  - `publicJobs_(lang: string) -> Array<{ ma, tieu_de, mo_ta, linh_vuc, tinh_thanh, luong, tieng_nhat, tu_cach, nhan_ung_vien, ky_tuc_xa }>`
    - Chỉ lấy đơn có `cong_khai === 'Y'`, không ẩn, và nhóm trạng thái là `dang_mo`.
    - `lang` là `'vi'` thì lấy `*_vi`, nếu trống thì lấy `*_ja`. Mọi ngôn ngữ khác lấy `*_ja`.
    - `linh_vuc`, `tieng_nhat`, `tu_cach` trả về **nhãn** của danh mục, không trả id.
  - `publicNews_() -> Array<{ ma, tieu_de, ngay, loai, noi_dung, anh_link, duong_dan_cu }>`: chỉ tin `xuat_ban`, mới nhất trước.
  - `publicSubmit_(payload: object) -> { ma: string, duplicate: boolean }`
  - `Engine.publicCall(fn: string, args: any[]) -> any`
    - `fn` không thuộc `PUBLIC_FNS` → `FORBIDDEN`.
    - Chạy trong `store.transaction`, với `platform.setIdentity('system', true)`, và gọi `ctx[fn](...args)`.

**`payload` của `publicSubmit_`:**
- Mọi loại đều có: `submission_id` (UUID do site công khai sinh), `loai`, `ngon_ngu`.
- `ung_tuyen` / `dang_ky_cv`:
  - `ho_ten_latin`: bắt buộc, ≤ 100, chỉ chữ Latin (có dấu vẫn được) và khoảng trắng.
  - `ngay_sinh`: bắt buộc, yyyy-MM-dd, tuổi 15–60.
  - `quoc_tich`: bắt buộc, ∈ ['VN', 'ID', 'MM', 'PH'].
  - `so_dien_thoai`: bắt buộc, ≤ 30.
  - `email`: không bắt buộc, phải hợp lệ.
  - `tieng_nhat` ∈ ['N5', 'N4', 'N3', 'N2', 'N1', 'none'].
  - `noi_o` ∈ ['trong_nhat', 'ngoai_nhat'].
  - `tu_cach_hien_tai` ∈ ['tts', 'tokutei1', 'du_hoc', 'khac', ''].
  - `da_do_ky_nang`, `xong_tts`: boolean.
  - `kinh_nghiem`: ≤ 1000.
  - `dong_y`: phải là `true`.
  - `job_ma`: bắt buộc khi `loai` là `ung_tuyen`, phải là đơn đang công khai.
  - `anh`: bắt buộc, dạng `{ name, mime, base64 }`.
  - `cv`: không bắt buộc, cùng dạng.
- `lien_he` / `tai_lieu`:
  - `ten_cong_ty`, `nguoi_lien_he`, `email`, `dien_thoai`, `tinh_thanh`: bắt buộc.
  - `nganh`: không bắt buộc.
  - `da_tuyen_nn`: boolean.
  - `noi_dung`: bắt buộc với `lien_he`, ≤ 2000.
- Lưu: một dòng `INTAKE` (`trang_thai` 'moi'; `du_lieu` = JSON các trường đã làm sạch, **không** chứa base64). Mỗi tệp là một dòng `FILE` với `loai_doi_tuong: 'INTAKE'` và `loai_giay_to` 'anh' / 'cv'.

- [ ] **Step 1: Write the failing tests**
  - `test('publicJobs_ lists only published open jobs and never exposes company data')`:
    - Tạo 3 đơn: một đơn công khai và đang mở, một đơn chưa công khai, một đơn công khai nhưng `trang_thai_don: 'da_du'`.
    - Kiểm tra: `assert.equal(list.length, 1)`, `assert.equal(JSON.stringify(list).includes(co.id), false)`, `assert.equal(JSON.stringify(list).includes(co.ten_phap_nhan), false)`.
  - `test('publicSubmit_ stores an INTAKE row and its photo, and is idempotent on submission_id')`:
    - Gửi hai lần cùng `submission_id`.
    - Kiểm tra: `ma` giống nhau, lần hai có `duplicate === true`, `listRecords('INTAKE')` có 1 dòng, `du_lieu` không chứa `'base64'`.
  - `test('publicSubmit_ rejects bad input without saving anything')`, lặp qua từng trường hợp:
    - `ngay_sinh: '1999-13-01'` → `/VALIDATION.*ngay_sinh/`
    - `quoc_tich: 'XX'` → `/VALIDATION.*quoc_tich/`
    - `dong_y: false` → `/VALIDATION.*dong_y/`
    - ảnh 3 MB + 1 byte → `/VALIDATION.*anh.*fileSize/`
    - ảnh là PDF → `/fileType/`
    - Sau tất cả: `INTAKE` và `FILE` vẫn trống.
  - `test('publicCall refuses functions outside PUBLIC_FNS')`: `f.engine.publicCall('listRecords', ['PERSON'])` ném `/FORBIDDEN/`.
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3: Implement** `Public.js` và `Engine.publicCall`.
  - Lưu tệp theo cách `uploadCaseFile` làm (tạo tệp qua platform rồi ghi một dòng `FILE`), dùng thư mục chung `intakeFolder_()`.
  - Kiểm tra trùng `submission_id` trong khóa `withLock_`.
- [ ] **Step 4:** Chạy → PASS.
- [ ] **Step 5: Commit** `feat(public): read-only job/news listing and web submission intake`

### Task 3: HTTP `/api/public/*` có khóa API

**Files:**
- Modify: `src/server/http.js` (route mới, đặt trước `if (url.pathname.startsWith('/api/'))`)
- Modify: `.env.example`, `README.md` (bảng biến môi trường: `PUBLIC_API_KEY`)
- Test: `tests/native/http.test.js`

**Interfaces:**
- Consumes: `engine.publicCall`.
- Produces (site công khai ở kế hoạch 2 dựa vào các endpoint này):
  - `GET /api/public/jobs?lang=vi` → `200 { ok: true, value: [...] }`
  - `GET /api/public/news` → `200 { ok: true, value: [...] }`
  - `POST /api/public/submissions` (body JSON là payload của Task 2) → `200 { ok: true, value: { ma, duplicate } }`. Lỗi kiểm tra dữ liệu → `400 { ok: false, error: 'VALIDATION|…' }`.
  - Header bắt buộc: `Authorization: Bearer <PUBLIC_API_KEY>`. So khóa bằng `timingSafeEqual` trên hash SHA-256 của hai bên, để độ dài không làm lộ thông tin.
  - `options.publicApiKey ?? process.env.PUBLIC_API_KEY`. Thiếu khóa hoặc khóa ngắn hơn 32 ký tự → 404. Sai khóa → 401.
  - Giới hạn lượt gọi bằng `limit(req, 'public', 600)` cho GET và `limit(req, 'public-submit', 60)` cho POST.
  - Không đọc và không đặt cookie. Không áp `checkOrigin` (đây là gọi máy chủ tới máy chủ).

- [ ] **Step 1: Write the failing test** `test('public API: 404 without a configured key, 401 with a wrong key, 200 with the right one')`
  - Dùng `createApp({ publicApiKey: 'k'.repeat(40), ... })` và gọi `fetch` thật như các test HTTP hiện có.
  - Kiểm tra:
    - Không có khóa cấu hình → `/api/public/jobs` trả 404.
    - Khóa sai → 401.
    - Khóa đúng → 200, `Array.isArray(body.value)`.
    - Response không có header `set-cookie`.
- [ ] **Step 2:** `node --test --test-concurrency=1 tests/native/http.test.js` → FAIL.
- [ ] **Step 3: Implement** các route và cập nhật `.env.example` / README.
- [ ] **Step 4:** Chạy → PASS. Chạy `npm test` → PASS.
- [ ] **Step 5: Commit** `feat(http): key-protected /api/public endpoints`

### Task 4: Duyệt / từ chối hồ sơ (`Intake.js`) và quyền xem tệp

**Files:**
- Create: `src/domain/Intake.js`
- Modify: `src/domain/Auth.js` (`FN_PERMS`)
- Modify: `src/domain/Visa.js` (hàm xem tệp `webFileInfo`: nhận `loai_doi_tuong === 'INTAKE'`)
- Modify: `src/domain/Scope.js` (phạm vi cho tệp của INTAKE)
- Test: `tests/native/intake.test.js`

**Interfaces:**
- Consumes: `publicSubmit_` (để tạo dữ liệu test), `savePersonNow_`, `createApplication`.
- Produces:
  - `listIntake(filter: { trang_thai?: string, loai?: string }) -> Array<intake + { files: [{ id, loai_giay_to, ten_file }] }>`
    - Chỉ trả loại người gọi được xem: `ung_tuyen` / `dang_ky_cv` cần `ho_so_web >= 1`. `lien_he` / `tai_lieu` cần `cong_ty >= 1`.
  - `approveIntakeCandidate(id: string, expectedSuaLuc: string, confirmDuplicate: boolean, mergePersonId: string) -> { person_id, application_id?, warning?: 'jobClosed' } | { duplicates }`. Cần `ho_so_web >= 2`.
  - `approveIntakeCompany(id: string, expectedSuaLuc: string, data: { company_id?: string, ten_co_so?: string }) -> { company_id, contact_id }`. Cần `cong_ty >= 2`.
  - `rejectIntake(id: string, expectedSuaLuc: string, reason: string, asDuplicate: boolean) -> intake`
  - `FN_PERMS`: `fnNeed_('ho_so_web', 2, ['approveIntakeCandidate'])`, `fnNeed_('cong_ty', 2, ['approveIntakeCompany'])`. `listIntake` và `rejectIntake` là `'base'` và tự kiểm tra quyền theo `loai` trong hàm.

**Quy tắc duyệt ứng viên:**
- Gọi `savePersonNow_('', personData, '', confirmDuplicate)`. Nếu nó trả về `{ duplicates }` thì trả lại nguyên như vậy, không đổi `INTAKE`.
- `personData` gồm:
  - `ho_ten_latin`, `ngay_sinh`, `so_dien_thoai`, `email`, `kinh_nghiem`.
  - `quoc_tich`, `tieng_nhat`, `tu_cach_luu_tru`: tra id trong LOOKUP theo nhãn. Không tìm thấy thì để trống và ghi giá trị gốc vào `ghi_chu`.
  - `nguon` = id của "ALTIMA CAREER".
  - `recruiter_staff_id` = người duyệt.
  - `ghi_chu` = các ô đã tick (`da_do_ky_nang`, `xong_tts`, `noi_o`) + `"Hồ sơ web <ma>"`.
- Có `mergePersonId` thì **không** tạo PERSON mới: chỉ gắn `person_id` vào INTAKE.
- Có `job_id`:
  - Đơn còn mở → gọi `createApplication({ person_id, job_id, ngay_gui: hôm nay })`.
  - Đơn đã đóng hoặc bị ẩn → bỏ qua và trả `warning: 'jobClosed'`.
  - Lưu ý: `createApplication` yêu cầu nhóm trạng thái sàng lọc của người là `san_sang`. PERSON mới tạo cần có trạng thái đó, hoặc lần tiến cử được để cho nhân viên tạo tay. Builder chọn một trong hai sau khi đọc `statusGroup_`, và ghi lý do trong commit.
- Cuối cùng: `INTAKE.trang_thai = 'da_duyet'`, ghi `person_id`, `xu_ly_boi`, `xu_ly_luc`. Cả việc này nằm trong một `withLock_` và so `sua_luc`.

- [ ] **Step 1: Write the failing tests**
  - `test('approving a web application creates the person, the referral, and sets the approver as recruiter')`:
    - `assert.equal(person.recruiter_staff_id, admin.row.id)`
    - `assert.equal(person.nguon, careerLookupId)`
    - `assert.equal(intake.trang_thai, 'da_duyet')`
  - `test('a second approval of the same intake gets CONFLICT and creates nothing')`: số PERSON không đổi.
  - `test('approving after the job closed creates the person and returns jobClosed')`
  - `test('duplicate person: returns duplicates first, merge links without creating')`
  - `test('sales sees company inquiries but not candidate submissions; recruiter sees neither')`
  - `test('recruiter cannot open an INTAKE photo link; admin can')`: `getFileLink` theo id FILE.
  - `test('approveIntakeCompany creates COMPANY + CONTACT and respects the duplicate-company rule')`
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3: Implement** `Intake.js`, `FN_PERMS`, quyền xem tệp.
- [ ] **Step 4:** Chạy → PASS. Chạy `npm test` → PASS.
- [ ] **Step 5: Commit** `feat(intake): approve/reject web submissions into person, referral or company`

### Task 5: Tự xóa hồ sơ bị từ chối hoặc trùng sau 183 ngày

**Files:**
- Modify: `src/domain/Intake.js` (`purgeExpiredIntake_`)
- Modify: `src/server/engine.js` (`purgeExpiredIntake(nowMs)`)
- Modify: `src/server/index.js` (gọi trong vòng hẹn giờ mỗi giờ có sẵn, trước khi kiểm tra sao lưu)
- Test: `tests/native/intake.test.js`

**Interfaces:**
- Produces:
  - `purgeExpiredIntake_(nowJst: string) -> number`: số dòng đã xóa.
  - `Engine.purgeExpiredIntake(nowMs: number) -> number`.
  - Xóa: dòng `INTAKE` có `trang_thai` ∈ ['tu_choi', 'trung'] và `xu_ly_luc` cách đây ít nhất 183 ngày, kèm các dòng `FILE` của nó. Gọi `store.purgeTrash` để xóa hẳn byte tệp, giống cách `purgeRecord` làm.

- [ ] **Step 1: Write the failing test** `test('rejected and duplicate intake rows and their files are purged after 183 days, approved ones are kept')`
  - Dùng `xu_ly_luc` giả, hoặc truyền `nowMs` lệch 184 ngày.
  - Kiểm tra: kết quả = 2; còn lại đúng 1 dòng `da_duyet`; `FILE` của 2 dòng bị xóa không còn.
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Chạy → PASS.
- [ ] **Step 5: Commit** `feat(intake): 183-day retention purge for rejected/duplicate submissions`

### Task 6: Màn hình "Chờ duyệt" và việc cần làm

**Files:**
- Create: `src/ui/IntakeUi.html`
- Modify: `src/ui/Index.html` (`include('IntakeUi')`, mục menu, chỉ hiện khi `can('ho_so_web') || can('cong_ty')`)
- Modify: `src/domain/Dashboard.js` (`getTasks`: thêm nhóm `ho_so_web`)
- Modify: `src/ui/I18n.html`
- Test: `tests/native/ui.test.js`, `tests/native/intake.test.js`

**Interfaces:**
- Consumes: `listIntake`, `approveIntakeCandidate`, `approveIntakeCompany`, `rejectIntake`, `getFileLink`.
- Produces: `getTasks` trả thêm một nhóm `{ group: 'ho_so_web', count }` cho người có quyền xem loại tương ứng. Count chỉ đếm `trang_thai === 'moi'`.

**Bố cục màn hình:**
- Danh sách:
  - Có các tab theo trạng thái (Mới / Đã duyệt / Từ chối / Trùng) và bộ lọc theo loại.
  - Mỗi dòng: mã, loại, tên, ngôn ngữ, đơn tuyển, thời gian nhận.
- Trang chi tiết:
  - Dữ liệu form, ảnh và CV (mở qua `getFileLink`).
  - Các nút: **Duyệt**, **Gộp vào người đã có** (hiện khi có trùng), **Từ chối** (có ô lý do), **Đánh dấu trùng**.
  - Khi có trùng: hiện danh sách nghi trùng do máy chủ trả về, giống hộp trùng hiện có ở hồ sơ ứng viên.
- Kiểu giao diện dùng lại class Hallmark có sẵn, không thêm CSS mới nếu không cần.

- [ ] **Step 1: Write the failing tests**
  - Trong `intake.test.js`: `test('getTasks counts new web submissions only for roles that may see them')`. Admin thấy count 2; recruiter không thấy nhóm này.
  - Trong `ui.test.js`, theo mẫu jsdom có sẵn: `test('intake page lists a new web application and approving it removes it from the New tab')`.
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Chạy cả hai file → PASS. Chạy `npm test` → PASS.
- [ ] **Step 5: Commit** `feat(ui): web submissions review page and task count`

### Task 7: Trường "Đăng công khai" trên đơn tuyển

**Files:**
- Modify: `src/ui/Jobs.html` (form đơn tuyển: nhóm "Đăng trên ALTIMA CAREER")
- Modify: `src/ui/I18n.html`
- Test: `tests/native/ui.test.js`

**Interfaces:**
- Consumes: các cột `JOB_ORDER` của Task 1. Không có hàm máy chủ mới (lưu qua `createRecord` / `updateRecord` sẵn có).

**Nhóm trường mới trong form:**
- Công tắc "Đăng công khai".
- Tiêu đề và mô tả tiếng Nhật, tiêu đề và mô tả tiếng Việt.
- Lương hiển thị, yêu cầu tiếng Nhật, tư cách lưu trú, ứng viên nhận, ký túc xá.
- Bật "Đăng công khai" mà chưa có `tieu_de_ja` → báo lỗi ngay trên form. Máy chủ cũng chặn: thêm vào `validate` của `JOB_ORDER` ở Task 1 nếu chưa có.
- Danh sách đơn tuyển hiện nhãn "Công khai" bên cạnh đơn đã đăng.

- [ ] **Step 1: Write the failing test** `test('job form saves public fields and shows the Public badge')`. Thêm một test ở máy chủ: `cong_khai: 'Y'` mà không có `tieu_de_ja` → `/VALIDATION.*tieu_de_ja/`.
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Chạy → PASS.
- [ ] **Step 5: Commit** `feat(ui): publish job orders to ALTIMA CAREER`

### Task 8: Màn hình "Tin tức"

**Files:**
- Create: `src/ui/NewsUi.html`
- Modify: `src/ui/Index.html` (menu, chỉ hiện khi `can('tin_tuc')`)
- Modify: `src/ui/I18n.html`
- Test: `tests/native/ui.test.js`

**Interfaces:**
- Consumes: bảng `NEWS` (Task 1) qua `listRecords` / `createRecord` / `updateRecord` / `setHidden`, và `publicNews_` (Task 2).

**Màn hình:**
- Danh sách tin: ngày, loại, tiêu đề, trạng thái.
- Form: tiêu đề, ngày, loại, nội dung (văn bản nhiều dòng), link ảnh, đường dẫn cũ (Webflow), và nút Nháp / Xuất bản.
- `anh_link` là URL ảnh đặt ở nơi khác (shortcut, xem phần Handoff).

- [ ] **Step 1: Write the failing test** `test('news page creates a draft, publishing it makes it appear in publicNews_')`.
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Chạy → PASS. Chạy `npm test` → PASS.
- [ ] **Step 5: Commit** `feat(ui): news editor for the corporate site`

### Task 9: Tài liệu

**Files:**
- Modify: `README.md` (mục Chức năng, mục Xóa dữ liệu (183 ngày), biến `PUBLIC_API_KEY`)
- Modify: `docs/ROLE_ACCESS.md` (hai nhóm quyền mới, ai xử lý loại hồ sơ nào)
- Modify: `docs/ERD.md` (`INTAKE`, `NEWS`, cột mới của `JOB_ORDER`)
- Modify: `docs/SITEMAP.md` (trang Chờ duyệt, Tin tức)

- [ ] **Step 1:** Cập nhật bốn tài liệu theo đúng tên bảng, cột và quyền đã làm ở Task 1–8.
- [ ] **Step 2:** Chạy `npm test` → PASS (không đổi mã).
- [ ] **Step 3: Commit** `docs: public API, intake queue, news, new permissions`

---

## Handoff / ghi chú cho người thực hiện

- **Shortcut đã chọn:** ảnh tin tức dùng `anh_link` (URL bên ngoài), không tải lên. Khi ALTIMA muốn tải ảnh lên thẳng, thêm `FILE` với `loai_doi_tuong 'NEWS'` và một route công khai trả ảnh.
- **Bản demo Netlify** (`src/demo/*`) mô phỏng RPC trong trình duyệt. Nếu build demo lỗi vì hàm mới, thêm các hàm đó vào danh sách của demo theo cách các hàm cũ đang được thêm. Demo không cần `/api/public/*`.
- Tất cả tên cột và bảng ở trên là quyết định của kế hoạch này. Kế hoạch 2 dùng đúng tên trong phần Produces của Task 2 và Task 3.
