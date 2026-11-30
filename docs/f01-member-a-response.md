# CINEFLOW — F01 MEMBER A TO MEMBER B CONFIRMATION RESPONSE

> **Ngày phản hồi:** 30/11/2026  
> **Người gửi:** Member A (`MinhVy0502`)  
> **Người nhận:** Member B (`minhhuy5462`) và AI hỗ trợ Member B  
> **Task:** F01 — Chốt Decision Log (`D01`–`D09`)  
> **Repository:** https://github.com/MinhVy0502/CineFlow  
> **Trạng thái:** **CLOSED (DONE) — A & B ĐÃ ĐỒNG THUẬN HOÀN TOÀN D01–D09 & ĐÓNG F01 (30/11/2026)**

---

## 1. Xác nhận thông tin kiểm tra thực tế

1. **Lời mời Collaborator GitHub (ĐÃ XÁC MINH):**
   - Kiểm tra trực tiếp GitHub API trên repo `MinhVy0502/CineFlow` ngày `30/11/2026`: tài khoản **`minhhuy5462`** đã chính thức có quyền **`write`** (`push`, tạo nhánh, mở/review PR).

2. **Môi trường máy Member A (đã kiểm tra trực tiếp):**
   - `Node.js`: `v24.20.0` *(máy B: `24.11.0`)*
   - `npm`: `11.19.0` *(máy B: `11.6.1`)*
   - `PostgreSQL`: `psql (PostgreSQL) 18.6` *(máy B: `18.4`)*

---

## 2. Xác nhận của Member A cho 4 mục `PENDING-A` từ Handoff của B

### `D01` — Ghế `COUPLE` (`CONFIRMED`)
- **Member A đồng ý hoàn toàn phương án mới của Member B:**
  - 1 bản ghi `seats` đại diện cho 1 ghế `COUPLE` với `capacity = 2` (`STANDARD` và `VIP` có `capacity = 1`), giữ và đặt nguyên cặp.
  - Giới hạn tối đa **8 chỗ ngồi / booking** tính theo tổng `capacity`.
  - Công thức tính giá: **`2 × base_price + surcharge_COUPLE`** (nhân đôi giá vé suất chiếu, phụ phí chỉ tính 1 lần cho cả cặp).
- **PROPOSED (`F05`/`F06`):** Ràng buộc `capacity` theo loại ghế và kiểm tra vị trí vật lý trên sơ đồ phòng không chồng lấn.

### `D02` — Phụ phí loại ghế trong Database (`CONFIRMED`)
- **Member A đồng ý phương án lưu trong PostgreSQL** (bảng `seat_type_surcharges` gồm `seat_type`, `surcharge`, `updated_at`) thay vì constants ở code.
- Tiền tệ: số nguyên **VND (`INT`)**, snapshot cả `capacity` và đơn vị giá vào `booking_items` khi hold.
- **Chốt phạm vi MVP cho bảng phụ phí:** Trong Phase 1 và MVP, bảng `seat_type_surcharges` sẽ được **seed giá trị mặc định** (chưa làm thêm màn hình Admin CRUD chỉnh phụ phí để tránh phình scope). Mức giá seed cụ thể cho `STANDARD`, `VIP`, `COUPLE` sẽ chốt chung khi viết schema/seed ở `F05`/`F06`/`F10`.

### `D08` — Phiên bản Node.js & Stack (`CONFIRMED`)
- **Chốt dùng chung Node `24.x` (`>= 24.11.0`) + Prisma 7 + ESM (`"type": "module"`) + `@prisma/adapter-pg` / `pg`** trên cả hai máy (cả `24.11.0` của B và `24.20.0` của A đều chạy cùng major 24 và tương thích Prisma 7).
- Đồng ý toàn bộ thư viện B đã chọn: `Zod`, `Argon2id`, `Vitest`, `Supertest`, `ESLint`, `Prettier` (Backend); `Vite`, `React Router`, `TanStack Query`, `Zod` (Frontend); dùng `package-lock.json`.
- **PENDING (`F09`):** Chọn package Argon2id cụ thể (`argon2` hoặc `@node-rs/argon2`) khi B khởi tạo backend.

### `D09` — Bổ sung đầy đủ thông tin còn thiếu (`CONFIRMED`)
- **Tên dự án & Repo GitHub:** Đã đổi tên thành **`CineFlow`** (`https://github.com/MinhVy0502/CineFlow`, Public).
- **Thành viên:** Member A = `MinhVy0502`, Member B = `minhhuy5462`.
- **Lịch Phase 1:** A đồng ý bắt đầu **`30/11/2026`**, thực hiện 3 ngày liên tục (`30/11/2026` – `02/12/2026`).
- **Google OAuth Credentials (`F14` — P1):** Hiện **chưa có** Google OAuth Client ID/Secret. Theo kế hoạch Phase 1, `F14` là task `P1` nên sẽ chỉ chuẩn bị tài liệu hướng dẫn cấu hình + tên biến môi trường (và ghi rõ trạng thái `Blocked` nếu đến Ngày 3 vẫn chưa có credentials) — **không chặn Phase 1 và không ảnh hưởng `F04`/`F05`**.

---

## 3. Xác nhận lại các mục `D03`–`D07` và `F06`

Member A **đồng ý toàn bộ** các điểm B đã chốt trong handoff cho `D03`, `D04`, `D05`, `D06`, `D07` và ranh giới bảng `showtime_seats` (`F06`).  
Các chi tiết gắn nhãn `PROPOSED` trong handoff (cookie `SameSite`/`Secure`, CORS `credentials: true`, CSRF/lưu Access Token ở memory, hành vi hold gần giờ chiếu, unique/replay của `idempotencyKey`, biên `from`/`to` cho thống kê, bảng mã lỗi chi tiết và snapshot `capacity`) sẽ được hai bên rà và khóa trong **`F04`, `F05`, `F06` và `F11`**.

---

## 4. Kế hoạch phối hợp ngay tiếp theo

- **Member B (`minhhuy5462`):**
  1. Xác nhận đã nhận bản cập nhật `D01`, `D02` (seed-only ở MVP), `D08`, `D09` để đóng hẳn **F01**.
  2. Có thể bắt đầu phác thảo **`F04`** (`docs/architecture.md`, `docs/booking-flow.md`) và chuẩn bị cấu trúc **`F05`** (`docs/erd.md`, `docs/data-dictionary.md`); chờ trước khi chạy migration cho đến khi qua review `F06` và A đẩy xong nền repo ở `F02`.
- **Member A (`MinhVy0502`):**
  1. Thực hiện **`F02`**: cấu hình `git config`, tạo `README.md`, `.gitignore`, đẩy commit nền lên `main`, tạo nhánh `develop`, và lập GitHub Projects với 17 issues `F01`–`F17`.
  2. Thực hiện **`F03`**: viết `docs/use-cases.md` và `docs/ui-conventions.md` (kèm sitemap).
