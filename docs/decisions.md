# CineFlow — Decision Log (F01)

- **Giai đoạn:** Phase 1 — Task `F01` (Đọc và thống nhất đặc tả)
- **Tài liệu tham chiếu:** `CineFlow — Đặc tả dự án (SRS v1.0)`, `Phase 1 Task Allocation v1.0`, `docs/f01-member-b-confirmation.md`, và bản handoff ngày `2026-11-30` từ Member B (`minhhuy5462`)
- **Thành viên:**
  - **Member A (Điều phối F01 / Identity & Cinema):** `MinhVy0502`
  - **Member B (Booking & Transactions):** `minhhuy5462`
- **Ngày tạo:** `2026-11-28` | **Cập nhật:** `2026-11-30`
- **Trạng thái F01:** `Done` *(Đóng ngày `2026-11-30` — Member A và Member B đã thống nhất hoàn toàn `D01`–`D09`, ranh giới `showtime_seats` (`F06`) và quyền repo `CineFlow`; chuyển sang `F02`, `F03`, `F04`)*

---

## 1. Baseline đã chốt (22 quyết định từ SRS v1.0)

Các hạng mục dưới đây giữ nguyên theo baseline SRS (`CONFIRMED`):

| Nhóm | Quyết định đã chốt | Trạng thái |
|---|---|---|
| Frontend | ReactJS + TypeScript; Tailwind CSS + shadcn/ui | `CONFIRMED` |
| Backend | NodeJS + TypeScript + ExpressJS | `CONFIRMED` |
| Database | PostgreSQL + Prisma ORM | `CONFIRMED` |
| Xác thực | JWT Access Token + Refresh Token; Email/Password + Google Login | `CONFIRMED` |
| Kiến trúc | Modular Monolith + Layered Architecture (`routes/middlewares -> controllers -> services -> Prisma`) | `CONFIRMED` |
| Repository | Một repo chứa `frontend/`, `backend/`, `docs/` (hai npm package độc lập, dùng `package-lock.json`) | `CONFIRMED` |
| Git workflow | `main` (ổn định) + `develop` (tích hợp) + `feature/*` (PR review chéo); **toàn bộ commit message viết bằng tiếng Việt** | `CONFIRMED` |
| API | REST; Swagger/OpenAPI; prefix `/api/v1` | `CONFIRMED` |
| Rạp | Một rạp, nhiều phòng chiếu | `CONFIRMED` |
| Loại ghế | `STANDARD`, `VIP`, `COUPLE` | `CONFIRMED` |
| Giá vé | Giá suất chiếu (`base_price`) + phụ phí loại ghế | `CONFIRMED` |
| Booking | Giữ ghế tối đa 5 phút; tối đa 8 chỗ ngồi/booking | `CONFIRMED` |
| Lịch chiếu | Nghỉ tối thiểu 15 phút giữa hai suất trong cùng phòng | `CONFIRMED` |
| Thanh toán | Thanh toán mô phỏng (`SUCCESS` / `FAILED`); không hỗ trợ hủy vé đã thanh toán | `CONFIRMED` |
| Vé | Booking Code (không làm QR code) | `CONFIRMED` |
| Trạng thái ghế | REST API, tải lại khi cần; không bắt buộc realtime/WebSocket | `CONFIRMED` |
| Giao diện (UI) | Customer: Dark Cinematic; Admin: Light; code UI trực tiếp (không cần Figma) | `CONFIRMED` |
| Quản lý | GitHub Projects; 2 Full-stack dev chia theo module | `CONFIRMED` |
| Phạm vi Phase 1 | 3 ngày (`30/11/2026` – `02/12/2026`): chốt thiết kế + bộ khung FE/BE/DB chạy local trên cả 2 máy | `CONFIRMED` |

### Phạm vi loại trừ (`CONFIRMED` — Không làm trong giai đoạn hiện tại)
- Nhiều rạp, cổng thanh toán thật, hoàn tiền/hủy vé đã thanh toán, QR code.
- CI/CD, Docker, container registry, staging/production, hosting/deployment, rollback/thông báo pipeline.
- Email/SMS thông báo, khuyến mãi, loyalty, quên mật khẩu.

---

## 2. Decision Log (`D01`–`D09`) — Tách rõ `CONFIRMED`, `PROPOSED`, `PENDING`

| ID | Chủ đề | Quyết định (`CONFIRMED`) | Chi tiết đề xuất chờ chốt ở F04–F06/F11 (`PROPOSED` / `PENDING`) | Owner | Date | Status |
|---|---|---|---|---|---|---|
| **D01** | **Ghế `COUPLE`** | - 1 bản ghi `seats` đại diện cho 1 ghế `COUPLE` (`capacity = 2`; `STANDARD`/`VIP` có `capacity = 1`).<br>- Giữ và đặt nguyên cặp.<br>- Giới hạn **8 chỗ ngồi/booking** tính theo tổng `capacity`.<br>- Công thức giá: **`2 × base_price + surcharge_COUPLE`** (nhân 2 giá suất chiếu, phụ phí tính 1 lần cho cả cặp). *(A đồng ý công thức mới của B).* | **PROPOSED (`F05`/`F06`):** Ràng buộc `capacity` theo loại ghế ở DB/service và kiểm tra vị trí vật lý trên sơ đồ phòng không chồng lấn. *(Cập nhật delta vào SRS/ERD).* | A + B | 2026-11-30 | `CONFIRMED (A+B)` |
| **D02** | **Phụ phí loại ghế & tiền tệ** | - Lưu phụ phí loại ghế trong **PostgreSQL** (bảng cấu hình thay vì constants cố định ở code).<br>- Tiền tệ dùng **số nguyên VND (`INT`)**, không dùng số thực.<br>- Snapshot đơn vị giá vào `booking_items` khi giữ ghế.<br>- Trong MVP chỉ **seed sẵn giá trị mặc định**, chưa thêm màn hình Admin CRUD phụ phí. *(A đồng ý phương án của B).* | **PROPOSED (`F05`/`F06`/`F10`):** Bảng `seat_type_surcharges` (`seat_type` PK/enum, `surcharge`, `updated_at`), snapshot cả `capacity` và giá tại `booking_items`.<br>**PENDING (`F05`/`F10`):** Chốt mức phụ phí mặc định cụ thể cho `STANDARD`, `VIP`, `COUPLE` khi seed. | A + B | 2026-11-30 | `CONFIRMED (A+B)` *(chi tiết seed ở `F05`/`F10`)* |
| **D03** | **Auth TTL, Refresh Token & Google Linking** | - Refresh Token truyền qua **`HttpOnly` Cookie**.<br>- Access Token TTL **`15 phút`**; Refresh Token TTL **`7 ngày`**.<br>- Áp dụng **Refresh Token Rotation**; lưu hash trong DB (`refresh_sessions`).<br>- Google Login: **Authorization Code + PKCE**, kiểm tra `email_verified`, **không tự động liên kết** tài khoản trùng email.<br>- Password hashing: **Argon2id**. | **PROPOSED (`F06`/`F09`/`F11`):** Cấu hình chi tiết `SameSite`/`Secure` cho cookie local, CORS `origins`/`credentials: true`, bảo vệ CSRF, cách giữ Access Token ở bộ nhớ FE, luồng liên kết tài khoản Google thủ công (nếu có) và chọn package Argon2id cụ thể (vd `argon2` hoặc `@node-rs/argon2`). | A (chính) + B (review) | 2026-11-30 | `CONFIRMED (A+B)` *(chi tiết kỹ thuật ở `F06`/`F09`)* |
| **D04** | **Đóng bán & sửa/xóa suất chiếu** | - Dừng bán khi suất chiếu đã bắt đầu (`starts_at <= now`).<br>- Giữ khoảng nghỉ tối thiểu **15 phút** giữa hai suất cùng phòng.<br>- Không sửa giá, phòng chiếu hoặc xóa cứng suất/phim đã có booking (dùng trạng thái ngừng hoạt động). | **PROPOSED (`F04`/`F06`):** Xác định danh sách trường được phép sửa khi chưa có booking và cách xử lý hold còn hạn khi gần giờ chiếu (vd: `hold_expires_at = min(now + 5m, starts_at)`). | A + B | 2026-11-30 | `CONFIRMED (A+B)` *(chi tiết biên ở `F04`/`F06`)* |
| **D05** | **Hold 5 phút, Concurrency & Mock Payment** | - **Lazy Expiration** cho hold **5 phút** (backend/DB làm nguồn sự thật về thời gian).<br>- Mock Payment `FAILED`: **cho phép thử lại** nếu hold còn hạn.<br>- Validation error: **HTTP `400`**; Xung đột ghế / hold hết hạn: **HTTP `409`**. Format lỗi: `{ "error": { "code": "...", "message": "..." } }`.<br>- Bắt buộc **Idempotency Key**; tối đa **1 payment `SUCCESS`/booking**.<br>- Dùng **DB Transaction + Row Locking** chống double booking. | **PROPOSED (`F04`/`F05`/`F06`/`F11`):** Chốt kiểm tra expiration ở cả `GET /showtimes/:id/seats`, `POST /bookings/hold`, `POST /bookings/:id/payments`; unique `(showtime_id, seat_id)`; partial unique index đảm bảo tối đa 1 `SUCCESS`/booking; phạm vi unique & replay/conflict khi `idempotencyKey` trùng payload khác; bảng mã lỗi chuẩn. | B (chính) + A (review) | 2026-11-30 | `CONFIRMED (A+B)` *(chi tiết ở `F04`/`F06`/`F11`)* |
| **D06** | **Phân quyền `ADMIN` & khóa tài khoản** | - Tách riêng `ADMIN` và `CUSTOMER`: **`ADMIN` không đặt vé** bằng tài khoản Admin.<br>- Khi khóa tài khoản: thu hồi toàn bộ `refresh_sessions` và middleware kiểm tra trạng thái active của user (không dựa vào route guard ở FE). | — | A + B | 2026-11-30 | `CONFIRMED (A+B)` |
| **D07** | **Timezone & Thống kê doanh thu** | - Lưu timestamp DB bằng **`UTC`**; hiển thị và gom nhóm báo cáo theo **`Asia/Ho_Chi_Minh`**.<br>- Chỉ tính payment `SUCCESS` vào doanh thu mô phỏng.<br>- Ghế `COUPLE` tính là **2 vé** trong báo cáo.<br>- Hỗ trợ `groupBy=day|month` và trả số liệu tổng hợp (`totalRevenue`, `confirmedBookings`, `totalTickets`). | **PROPOSED (`F05`/`F06`/`F11`):** Dùng PostgreSQL `timestamptz`; thống nhất ranh giới biên `from`/`to` (inclusive/exclusive theo ngày `Asia/Ho_Chi_Minh`) và schema response cụ thể trong OpenAPI. | B (chính) + A (review) | 2026-11-30 | `CONFIRMED (A+B)` *(chi tiết truy vấn ở `F05`/`F11`)* |
| **D08** | **Node.js, Prisma, ESM & Thư viện** | - **Node.js:** Dùng chung **Node `24.x` (`>= 24.11.0`)** trên cả 2 máy (máy A `24.20.0`, máy B `24.11.0`), commit `package-lock.json`.<br>- **Prisma & Module:** **Prisma Major 7**, **ESM (`"type": "module"`)**, driver/adapter **`@prisma/adapter-pg`** + **`pg`**.<br>- **Backend libs:** `Zod` (validate), `Argon2id` (hash password), `Vitest` + `Supertest` (test), `ESLint` + `Prettier`.<br>- **Frontend libs:** `Vite`, `React Router`, `TanStack Query`, `Zod`. | **PENDING (`F09`/`F10`):** Chốt package Argon2id cụ thể (`argon2` hay `@node-rs/argon2`) và phiên bản exact của các dependency trong `package.json` + `package-lock.json` khi scaffold ở Ngày 2. | A + B | 2026-11-30 | `CONFIRMED (A+B)` *(chốt package cụ thể ở `F09`)* |
| **D09** | **Repo, Thành viên, Lịch & OAuth Credentials** | - **Tên dự án & Repo:** **`CineFlow`** (`https://github.com/MinhVy0502/CineFlow`, Public — đã đổi từ `BooksCinema` ngày `30/11/2026`).<br>- **Thành viên:** A = `MinhVy0502` (`admin`), B = `minhhuy5462` (`write`, đã xác nhận accept trên GitHub ngày `30/11/2026`).<br>- **Lịch Phase 1:** Bắt đầu **`30/11/2026`**, 3 ngày liên tục (dự kiến xong **`02/12/2026`**).<br>- **Quy ước commit:** Toàn bộ commit message viết bằng **tiếng Việt**.<br>- **Google OAuth credentials (`F14` — P1):** Hiện **chưa có** Google OAuth Client ID/Secret; giữ `F14` ở mức chuẩn bị tài liệu cấu hình & env spec, không chặn Phase 1. | **PENDING (`F02` / `F14`):**<br>1. Hoàn tất đẩy `main` / `develop`, 17 issues & GitHub Projects ở `F02`.<br>2. `F14` (P1) ghi `Blocked` nếu tới Ngày 3 vẫn chưa có Google OAuth credentials. | A + B | 2026-11-30 | `CONFIRMED (A+B)` |

---

## 3. Ranh giới bảng giao nhau `showtime_seats` (`F06`) — `CONFIRMED (A + B)`

| Member A (`MinhVy0502`) | Member B (`minhhuy5462`) |
|---|---|
| Tạo suất chiếu (`showtimes`) và dữ liệu nền phòng/ghế | API đọc sơ đồ và trạng thái ghế (`GET /showtimes/:id/seats`) |
| Khởi tạo bản ghi `showtime_seats` (trạng thái ban đầu `AVAILABLE`) khi tạo suất chiếu hoặc seed | Giữ ghế (`HELD`), hủy hold, hết hạn (`lazy expiration`) |
| Không ghi đè trạng thái booking từ module quản lý suất chiếu | Cập nhật `AVAILABLE <-> HELD -> BOOKED` trong transaction kèm `booking_id` & `hold_expires_at`, thanh toán và chống double booking |

---

## 4. Ghi nhận môi trường thực tế cả hai máy (`2026-11-30`)

| Thành phần | Member A (`MinhVy0502` — đã kiểm tra trực tiếp) | Member B (`minhhuy5462` — theo handoff ngày 30/11/2026) | Ghi chú |
|---|---|---|---|
| **Node.js** | `v24.20.0` | `24.11.0` | Thống nhất `>= 24.11.0 < 25` + `package-lock.json` |
| **npm** | `11.19.0` | `11.6.1` | Độc lập 2 package `frontend/` & `backend/` |
| **PostgreSQL** | `psql (PostgreSQL) 18.6` (`C:\Program Files\PostgreSQL\18\bin\psql.exe`) | `18.4` | Cùng họ PostgreSQL 18 |
| **GitHub Access** | Owner (`admin`) | Collaborator (`write` — đã accept ngày `30/11/2026`) | Đã kiểm chứng qua GitHub API |
| **Local Git (`e:\BooksCinema`)** | Branch `main`, `origin` = `https://github.com/MinhVy0502/CineFlow.git`; đã đặt `user.name` (`MinhVy0502`) & `user.email` theo tài khoản GitHub | Đã có quyền `write` (clone từ GitHub) | Đang thực hiện `F02` |

---

## 5. Checklist nghiệm thu F01

- [x] A và B đã đọc SRS v1.0, xác nhận 22 lựa chọn baseline và phạm vi loại trừ.
- [x] B đã gửi phản hồi xác nhận `D01`–`D08` và ranh giới `showtime_seats`.
- [x] A đã xác nhận đồng ý công thức `D01`, lưu DB `D02`, chuẩn Node `D08`, lịch `30/11–02/12/2026` và trạng thái OAuth `D09`.
- [x] B đã accept lời mời collaborator vào repo `MinhVy0502/CineFlow` (`write`).
- [x] B đã xác nhận lại bản cập nhật `D01`, `D02` (seed-only ở MVP), `D08`, `D09` qua [f01-member-a-response.md](./f01-member-a-response.md) — **F01 đóng ngày `2026-11-30`**. *(Các chi tiết thiết kế `PROPOSED` và mục seed phụ phí / Argon2id / F14 OAuth credentials chuyển tiếp sang `F04`–`F06`, `F09`–`F11`, `F14` theo đúng kế hoạch).*
