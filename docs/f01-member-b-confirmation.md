# CineFlow — Phiếu Xác Nhận Dành Cho Member B (`minhhuy5462`)

> **Mục đích:** Hoàn tất bước **F01 (Thống nhất đặc tả & Decision Log `D01`–`D09`)** giữa **Member A (`MinhVy0502`)** và **Member B (`minhhuy5462`)** trước khi bạn bắt đầu thiết kế kiến trúc (`F04`), ERD (`F05`), khởi tạo Express (`F09`) và Prisma/PostgreSQL (`F10`).
>
> Bạn chỉ cần đánh dấu `[x]` vào phương án chọn hoặc ghi câu trả lời ngắn ngay dưới từng mục rồi gửi lại cho mình (hoặc review chung 15 phút).

---

## 0. Thông tin chung & kiểm tra môi trường trước khi bắt đầu

- **Repository GitHub (Public):** https://github.com/MinhVy0502/CineFlow
- **Lời mời Collaborator (`write`):** Đã gửi tới tài khoản GitHub **`minhhuy5462`** — vào https://github.com/MinhVy0502/CineFlow/invitations (hoặc email GitHub) để bấm **Accept invitation**.
- **Hiện trạng máy Member A (`MinhVy0502`):**
  - `Node.js`: `v24.20.0` | `npm`: `11.19.0`
  - `PostgreSQL`: bản `18` (`C:\Program Files\PostgreSQL\18`)

**Nhờ bạn B kiểm tra và điền giúp trên máy của bạn:**
- [ ] Đã Accept lời mời vào repo `MinhVy0502/CineFlow`
- [ ] Đã đọc SRS v1.0 và tài liệu Phase 1 (đồng ý phạm vi 3 ngày chỉ dựng skeleton + DB + Health Check chạy local, chưa làm CI/CD, Docker hay chức năng đặt vé đầy đủ)
- **Phiên bản `Node.js` (`node -v`) máy B:** `________________`
- **Phiên bản `npm` (`npm -v`) máy B:** `________________`
- **PostgreSQL local trên máy B (đã cài chưa / bản mấy):** `________________`
- **Ngày dự kiến bắt đầu Day 1 (3 ngày Phase 1):** `________________`

---

## 1. Các mục cần Member B trực tiếp quyết định / xác nhận

### 1.1. `D08` — Phiên bản Node, Prisma, ESM/CJS & thư viện bổ sung *(chặn `F09`, `F10`)*
> **Lưu ý kỹ thuật:** Máy A đang cài **Node v24.20.0**. Theo tài liệu Prisma mới, **Prisma 7** hỗ trợ chính thức Node 24 (`>= 20.19.0`), nhưng **bắt buộc dùng ESM (`"type": "module"`)** và driver adapter (`@prisma/adapter-pg`). Trong khi đó **Prisma 6** dùng được CommonJS hoặc ESM nhưng không lấy Node 24 làm baseline chính thức.

- **Chọn cấu hình Node + Prisma cho Backend:**
  - [ ] **Phương án A (đề xuất nếu giữ Node 24):** Dùng **Node 24 + ESM (`"type": "module"`) + Prisma 7** (`@prisma/adapter-pg`, TypeScript `>= 5.4`)
  - [ ] **Phương án B:** Cả 2 máy đồng bộ về **Node 22 LTS + Prisma 6**
- **Chọn thư viện tối thiểu cho Backend / Test:**
  - Validate request: [ ] `Zod` | Khác: `________`
  - Hash mật khẩu: [ ] `bcrypt` | [ ] `Argon2id`
  - Test runner (`F15`): [ ] `Vitest` + `Supertest` | Khác: `________`
  - Format/Lint: [ ] `ESLint` + `Prettier`
- **Frontend (A đề xuất, B xem qua):** `Vite` + `React Router` + [ ] `TanStack Query` hoặc [ ] `fetch` wrapper + `Zod`
- **Ghi chú của B:** `________________________________________`

---

### 1.2. `D01` — Ghế `COUPLE`: cách lưu DB, giới hạn 8 ghế & tính giá *(chặn `F05` ERD)*
> Tài liệu yêu cầu **không chạy migration trước khi 2 người chốt cách biểu diễn `COUPLE`**.

- **Cách lưu trong bảng `seats`:**
  - [ ] **Cách A (khuyến nghị vì gọn):** Lưu **1 dòng `seats`** có `type = COUPLE` (đại diện cho 1 ghế đôi 2 chỗ, vd nhãn `J1-J2`); trong logic booking tính **1 ghế `COUPLE` = 2 chỗ** khi kiểm tra giới hạn **tối đa 8 ghế/booking** (tức tối đa 4 ghế đôi, hoặc 6 ghế thường + 1 ghế đôi).
  - [ ] **Cách B:** Lưu **2 dòng `seats`** liền nhau, gắn chung `couple_group_id`; khi chọn 1 vị trí bắt buộc chọn cả cặp (tính 2/8).
- **Cách tính giá cho 1 ghế `COUPLE`:**
  - [ ] **Tính theo cặp:** `1 * (base_price + surcharge_COUPLE)`
  - [ ] **Tính theo từng chỗ ngồi:** `2 * (base_price + surcharge)`
- **Xác nhận / ý kiến của B:** `________________________________________`

---

### 1.3. `D02` — Phụ phí loại ghế & tiền tệ *(chặn `F05` ERD)*
- **Tiền tệ:** Số nguyên **VND** (`INT`), không dùng số thực (`float`). Giá đơn vị được snapshot vào `booking_items` tại thời điểm giữ ghế.
- **Nơi lưu phụ phí theo loại ghế (`STANDARD`, `VIP`, `COUPLE`):**
  - [ ] **Phương án A (đơn giản cho MVP):** Cấu hình cố định ở Backend config/constants (hoặc enum mapping) — không cần bảng admin chỉnh phụ phí riêng.
  - [ ] **Phương án B:** Tạo bảng cấu hình phụ phí trong DB (`seat_type_surcharges`).
- **Xác nhận của B:** `________________________________________`

---

### 1.4. `D05` — Hold 5 phút, hết hạn & Mock Payment *(B phụ trách chính `F04`, `FR-11`–`FR-15`)*
- **Cơ chế hết hạn hold (5 phút theo giờ server/DB):**
  - [ ] Dùng **`lazy expiration`** (kiểm tra & nhả ghế hết hạn ngay khi gọi API xem ghế `GET /showtimes/:id/seats`, giữ ghế `POST /bookings/hold` và thanh toán `POST /bookings/:id/payments`).
- **Khi Mock Payment trả kết quả `FAILED`:**
  - [ ] Cho phép khách **thử thanh toán lại** nếu hold 5 phút vẫn còn hạn (khuyến nghị theo SRS).
  - [ ] Đánh dấu booking `CANCELLED`/`FAILED` và nhả ghế ngay lập tức.
- **Chống thanh toán lặp (Idempotency):**
  - [ ] Bắt buộc client gửi `idempotencyKey` + ràng buộc unique trong `payments` (tối đa **1 payment `SUCCESS`** trên 1 booking).
- **HTTP Status Code cho lỗi validation đầu vào (cùng format `{ "error": { "code": "...", "message": "..." } }`):**
  - [ ] `400 Bad Request` | [ ] `422 Unprocessable Entity`
  *(Lưu ý: xung đột giữ ghế / hết hạn hold thống nhất dùng `409 Conflict`)*
- **Xác nhận / bổ sung của B:** `________________________________________`

---

### 1.5. `D07` — Timezone, báo cáo doanh thu & đếm số vé `COUPLE` *(B phụ trách chính `FR-18`, `FR-19`)*
- **Timezone:** Lưu timestamp trong PostgreSQL bằng **`UTC`**; hiển thị và gom nhóm báo cáo doanh thu theo **`Asia/Ho_Chi_Minh` (`+07:00`)**.
- **Đếm "số vé" trong thống kê khi có ghế `COUPLE`:**
  - [ ] **1 ghế `COUPLE` = 1 vé** (đếm theo đơn vị ghế/item đã đặt).
  - [ ] **1 ghế `COUPLE` = 2 vé** (đếm theo số chỗ ngồi thực tế).
- **Nhóm dữ liệu API `GET /admin/statistics/revenue?from=...&to=...`:**
  - [ ] Trả tổng hợp (`totalRevenue`, `confirmedBookings`, `totalTickets`) + danh sách **theo ngày** (mặc định).
  - [ ] Hỗ trợ thêm tham số `groupBy=day|month`.
- **Xác nhận của B:** `________________________________________`

---

### 1.6. `D04` & `D06` — Quy tắc bán vé suất chiếu & quyền `ADMIN`
- **`D04` (Đóng bán & sửa/xóa suất chiếu):**
  - [ ] Ngừng nhận giữ ghế khi suất chiếu đã bắt đầu (`starts_at <= now`) — B xác nhận sẽ check điều kiện này trong `POST /bookings/hold`.
  - [ ] Không sửa giá/phòng hoặc xóa cứng suất chiếu/phim đã có booking (chỉ chuyển trạng thái ngừng hoạt động hoặc trả `409`).
- **`D06` (Phân quyền `ADMIN` & khóa tài khoản):**
  - [ ] Tách riêng role `ADMIN` và `CUSTOMER` (tài khoản `ADMIN` chỉ quản trị, muốn đặt vé thì dùng tài khoản `CUSTOMER`) **HOẶC** [ ] Cho phép `ADMIN` đặt vé như `CUSTOMER`.
  - [ ] Khi khóa tài khoản: thu hồi toàn bộ `refresh_sessions` và middleware kiểm tra trạng thái user active.
- **Xác nhận của B:** `________________________________________`

---

### 1.7. `D03` — Auth TTL, Refresh Token & Google Login *(A phụ trách chính, B review để khớp middleware & CORS)*
- **Cách truyền & lưu Refresh Token:**
  - [ ] **Cách A (`HttpOnly` Cookie — bảo mật hơn):** Backend set refresh token vào cookie `HttpOnly` (`SameSite=Lax`, bật `CORS credentials: true`).
  - [ ] **Cách B (JSON body — đơn giản hơn khi test API/Postman):** Trả `accessToken` + `refreshToken` qua JSON body, FE lưu ở bộ nhớ/storage theo quy ước.
- **Thời hạn đề xuất:** Access Token `15m`, Refresh Token `7d` (rotation mỗi lần refresh + lưu hash trong `refresh_sessions`).
- **Google Login (`FR-03`):** Đề xuất Authorization Code + PKCE (hoặc kiểm tra ID token/OAuth flow phía server); chỉ cho liên kết nếu email Google đã xác minh (`email_verified = true`) hoặc cần xác nhận quy tắc khi trùng email.
- **Xác nhận của B (để khớp auth middleware & CORS ở `F09`):** `________________________________________`

---

## 2. Xác nhận trách nhiệm bảng giao nhau `showtime_seats` (`F06`)

Theo SRS v1.0, cả 2 cần thống nhất ranh giới sở hữu bảng `showtime_seats`:
- **Member A:** Tạo bản ghi `showtime_seats` (trạng thái ban đầu `AVAILABLE`) khi Admin tạo mới suất chiếu (`showtimes`) hoặc khi chạy seed nền.
- **Member B:** Đọc và cập nhật trạng thái `AVAILABLE ↔ HELD → BOOKED` (kèm `booking_id`, `hold_expires_at`) trong transaction giữ ghế, hủy hold, hết hạn và thanh toán.

- **B xác nhận ranh giới này:** [ ] Đồng ý | Ghi chú nếu muốn điều chỉnh: `________________`

---

## 3. Bước tiếp theo ngay sau khi B phản hồi

1. A tổng hợp câu trả lời của B vào `docs/decisions.md` và đóng **F01**.
2. A thực hiện **F02** (push commit đầu tiên lên `main`, tạo nhánh `develop`, lập GitHub Projects với 17 issues `F01`–`F17`).
3. B bắt đầu **F04** (`docs/architecture.md`, `docs/booking-flow.md`) và **F05** (`docs/erd.md`, `docs/data-dictionary.md`) song song với **F03** của A.
