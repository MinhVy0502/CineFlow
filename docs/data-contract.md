# CineFlow — Data Contract & Rà soát thiết kế chung (`F06`)

- **Task:** `F06` — Review thiết kế chung và chốt Data Contract ([Issue #6](https://github.com/MinhVy0502/CineFlow/issues/6))
- **Owner:** Chung — Member A (`MinhVy0502`) & Member B (`minhhuy5462`)
- **Ngày tổng hợp:** `2026-12-02`
- **Tài liệu nguồn đã rà soát chéo:**
  - `F01`: [decisions.md](./decisions.md) (`D01`–`D09`, ranh giới `showtime_seats`)
  - `F03` ([PR #18](https://github.com/MinhVy0502/CineFlow/pull/18) — đã merge): [use-cases.md](./use-cases.md), [ui-conventions.md](./ui-conventions.md)
  - `F04` ([PR #19](https://github.com/MinhVy0502/CineFlow/pull/19) — đã merge & A duyệt): [architecture.md](./architecture.md), [booking-flow.md](./booking-flow.md)
  - `F05` ([PR #21](https://github.com/MinhVy0502/CineFlow/pull/21) — A đã `APPROVED` kèm phản hồi thống nhất giữa A & B): `docs/erd.md`, `docs/data-dictionary.md`
  - `F09` / `F10` ([PR #23](https://github.com/MinhVy0502/CineFlow/pull/23), [PR #24](https://github.com/MinhVy0502/CineFlow/pull/24) — A đã test trên Node `v24.20.0` + PostgreSQL 18 và `APPROVED`)

---

## 1. Xác nhận rà soát chéo (`F03` ↔ `F04` ↔ `F05`)

Hai thành viên đã rà soát toàn bộ các điểm `PROPOSED` chuyển tiếp từ `F01`–`F05` qua quá trình review **PR #18**, **PR #19**, **PR #21** và kiểm chứng migration thực tế ở **PR #24** (`20261202000000_init`):

- Không còn mâu thuẫn giữa Sitemap/UI (`F03`/`F08`), Luồng kiến trúc/giao dịch (`F04`), Thiết kế DB 14 bảng (`F05`) và Prisma schema/migration (`F10`).
- Các quy ước dưới đây là **hợp đồng dữ liệu dùng chung** cho đặc tả OpenAPI (`F11`) và triển khai Frontend/Backend sau Phase 1.

---

## 2. Hợp đồng đặt tên trường & DTO dùng chung (DB ↔ Prisma ↔ API ↔ FE)

| Chủ đề | Tên cột PostgreSQL (`snake_case`) | Prisma / API DTO / Frontend (`camelCase`) | Quy tắc bắt buộc |
|---|---|---|---|
| **Thời gian suất chiếu** | `start_at`, `end_at`<br>`start_at_snapshot`, `end_at_snapshot` | `startAt`, `endAt`<br>`startAtSnapshot`, `endAtSnapshot` | Dùng thống nhất 1 chuẩn `startAt`/`endAt` (thay cho các bản nháp cũ ghi `starts_at`/`startsAt`). Lưu DB bằng `TIMESTAMPTZ(3)` (UTC); hiển thị và nhóm báo cáo theo `Asia/Ho_Chi_Minh`. |
| **Tên người dùng** | `users.full_name` | `fullName` | Mọi API auth/profile/admin trả hoặc nhận tên đều dùng `fullName` (thay cho `name` ở nháp UC-04). Không rỗng sau `trim`. |
| **Hồ sơ cá nhân (`/me`)** | `users.full_name`, `phone`, `avatar_url` | `fullName`, `phone`, `avatarUrl` | `PATCH /api/v1/me` chỉ cho sửa 3 trường này. Trường vắng mặt thì bỏ qua; cho phép `null` để xóa `phone`/`avatarUrl`; `fullName` bắt buộc có nội dung (không nhận `null`/rỗng). Không cho tự sửa `role` hay `status`. |
| **Thông tin phim (`movies`)** | `release_date` (`DATE`), `age_rating` (`TEXT`), `trailer_url` (`TEXT`) | `releaseDate`, `ageRating`, `trailerUrl` | `releaseDate` bắt buộc khi tạo phim (`POST`); khi `PATCH` từng phần thì bỏ qua trường vắng mặt và từ chối `null`. `trailerUrl` tùy chọn (nullable; MVP chưa hiển thị nút xem trailer ở UI chọn ghế). `ageRating` nullable; nếu khác `null` giới hạn trong `P`, `K`, `T13`, `T16`, `T18` (Zod + SQL `CHECK`). |
| **Mã ghế hiển thị** | `seats.(row_label, seat_number, capacity)` & `booking_items.seat_code_snapshot` | `rowLabel`, `seatNumber`, `capacity`, `seatCode` | Format chung giữa FE và snapshot DB: ghế đơn `A1` (`${rowLabel}${seatNumber}`), ghế đôi `J1-J2` (`${rowLabel}${seatNumber}-${rowLabel}${seatNumber + 1}`). |

---

## 3. Hợp đồng `Auth`, `Cookie`, `CORS` & `CSRF` (`D03`, `F04`, `F09`)

| Hạng mục | Hợp đồng đã chốt (A + B) |
|---|---|
| **Origin & Base URL** | FE chạy tại `http://localhost:5173`; BE chạy tại `http://localhost:3000`; prefix API là `/api/v1` (dùng thống nhất `localhost`, không trộn `127.0.0.1`). |
| **CORS** | Chỉ whitelist `FRONTEND_ORIGIN` (không dùng wildcard `*`), bật `credentials: true` (`backend/src/app.ts` đã cấu hình và test ở `F09`). |
| **Tokens & Storage** | Access Token JWT (`TTL 15 phút`) lưu ở **memory** Frontend. Refresh Token JWT (`TTL 7 ngày`) lưu trong `HttpOnly` Cookie (`SameSite=Lax`, `Secure` trên HTTPS, `Path=/api/v1/auth`), chỉ lưu hash trong `refresh_sessions` kèm `family_id` & `parent_id` cho Token Rotation. |
| **CSRF & Origin check** | Mọi mutation dựa trên refresh cookie (`/api/v1/auth/refresh`, `/api/v1/auth/logout`) phải kiểm tra `Origin` khớp allowlist và kèm CSRF token (`X-CSRF-Token`, cấp qua bootstrap endpoint khi triển khai module Auth). |
| **Password & Google OAuth** | Hash mật khẩu bằng package **`argon2`** (`^0.44.0`). Google Login dùng **Authorization Code + PKCE**, bắt buộc `email_verified = true`, không tự động liên kết tài khoản trùng email chưa xác nhận sở hữu (`oauth_accounts` + `users` tạo cùng transaction cho user Google-only). |

---

## 4. Hợp đồng `Halls`, `Seats`, `Seat Type Surcharges` & `Showtimes` (`D01`, `D02`, `D04`)

### 4.1. Sơ đồ ghế & Chống chồng vị trí `COUPLE`
- Ghế `STANDARD` & `VIP` có `capacity = 1`; `COUPLE` lưu **1 dòng `seats`** với `capacity = 2` và chiếm nửa khoảng cột `[seat_number, seat_number + capacity)`.
- Ràng buộc `seats_nonoverlap` (`EXCLUDE USING gist` với `btree_gist`) áp dụng cho **tất cả ghế trong `seats` kể cả `status = INACTIVE`** để không tạo ghế mới đè lên vị trí ghế đang khóa/hỏng.
- Kiểm tra đủ hai biên sơ đồ: chỉ số hàng từ `1` đến `halls.row_count` (`AA = 27`), `seat_number >= 1` và `seat_number + capacity - 1 <= halls.column_count`.
- Ghế từng tham chiếu trong `showtime_seats` bị `ON DELETE RESTRICT` bảo toàn lịch sử; khi ngừng dùng chỉ chuyển `seats.status = INACTIVE`, không xóa cứng hay dời tọa độ.

### 4.2. Phụ phí loại ghế & Công thức giá (VND nguyên)
- Bảng `seat_type_surcharges` dùng dữ liệu seed mặc định trong MVP (**không** có màn hình Admin CRUD phụ phí):
  - `STANDARD`: `+0` VND → Giá đơn vị = `base_price`
  - `VIP`: `+30.000` VND → Giá đơn vị = `base_price + 30.000`
  - `COUPLE`: `+40.000` VND/cặp → Giá đơn vị = `2 × base_price + 40.000`
- Với suất seed `base_price = 80.000` VND, giá 3 dòng ghế lần lượt là `80.000` / `110.000` / `200.000` VND *(đã kiểm chứng trên PostgreSQL 18 ở PR #24)*.
- Khi giữ ghế, `booking_items` snapshot đầy đủ `seat_type_snapshot`, `seat_code_snapshot`, `capacity_snapshot`, `base_price_snapshot`, `surcharge_snapshot`, `unit_price_snapshot = capacity_snapshot × base_price_snapshot + surcharge_snapshot`.

### 4.3. Ranh giới bảng giao nhau `showtime_seats` & Trạng thái suất chiếu
- **Member A** tạo `showtimes` và khởi tạo tập `showtime_seats` (`status = AVAILABLE`) cho các ghế `seats.status = ACTIVE` trong cùng transaction; không tạo dòng tồn bán cho ghế `INACTIVE` ở suất mới.
- **API `GET /api/v1/showtimes/:id/seats` (Member B)** trả kèm thông tin vị trí và trạng thái hiển thị **`DISABLED`** (cùng `capacity`) đối với các ghế `seats.status = INACTIVE` trong phòng để FE vẽ đúng lưới hàng/cột.
- **Trạng thái `ShowtimeStatus` (`SCHEDULED`, `INACTIVE`, `CANCELLED`):**
  - `SCHEDULED` và `INACTIVE` **đều chiếm lịch phòng** (bao gồm khoảng nghỉ tối thiểu **15 phút** trước & sau với các suất cùng phòng). Chỉ `CANCELLED` (khi không còn hold `PENDING` hợp lệ hoặc vé `CONFIRMED`) mới nhả lịch phòng.
  - Khi suất chuyển sang `INACTIVE`, hệ thống **chặn cả hold mới lẫn thanh toán mới** (kể cả hold `PENDING` còn hạn) và trả `409 SHOWTIME_CLOSED` (không ghi `payment FAILED`). Vé `CONFIRMED` từ payment `SUCCESS` đã commit trước khi `INACTIVE` vẫn hợp lệ; request replay hợp lệ vẫn trả lại snapshot kết quả trước đó.

---

## 5. Hợp đồng `Booking Hold`, `Mock Payment`, `Locking` & `Thống kê` (`D05`–`D07`, `F04`, `F05`)

1. **Thứ tự khóa toàn cục (bắt buộc cho mọi writer):**
   `users` → `halls` → `showtimes` → `bookings` → `showtime_seats` (theo thứ tự ID tăng dần khi khóa nhiều dòng booking/seat; không bao giờ khóa ngược chiều).
   - Admin khóa tài khoản (`status = LOCKED`) chỉ khóa `users` và thu hồi toàn bộ `refresh_sessions` trong cùng transaction; hold `PENDING` cũ giữ nguyên đến khi hết hạn tự nhiên (`lazy expiration`), mọi request mới (`refresh`, `hold`, `payment`, `cancel`) khóa `users` kiểm tra `ACTIVE` trước khi khóa `showtimes` và chặn với `403 ACCOUNT_INACTIVE`.
   - `ADMIN` không được đặt vé (`403 ROLE_FORBIDDEN`).

2. **Hold 5 phút & Deadline:**
   - Giới hạn **tối đa 8 chỗ ngồi/booking** theo tổng `capacity` (`COUPLE` tính 2).
   - Mỗi user có tối đa **1 hold `PENDING` trên mỗi suất** (bảo vệ bằng partial unique index `bookings_one_pending`).
   - Sau khi lấy đủ khóa, lấy thời gian quyết định từ DB bằng **`clock_timestamp()`** (không dùng timestamp đầu transaction). `holdExpiresAt = min(decisionTime + 5 phút, startAt)`. Hold hết hạn tại đúng deadline (`now >= holdExpiresAt` hoặc `now >= startAt`).
   - Áp dụng **Lazy Expiration** nhất quán ở `GET /showtimes/:id/seats`, `POST /bookings/hold`, `POST /bookings/:id/payments`, `POST /bookings/:id/cancel` và hiển thị lịch sử vé. Khi cleanup expired hold phát hiện request đến sau deadline, **commit cleanup trước** rồi trả `409 HOLD_EXPIRED`.

3. **Mock Payment & Idempotency Replay:**
   - Tối đa **1 payment `SUCCESS` / booking** (partial unique index `payments_one_success`).
   - Request gửi `{ outcome: "SUCCESS" | "FAILED", idempotencyKey }` (bổ sung chuẩn payload ở `F11`). Server luôn kiểm tra xác thực + quyền sở hữu trước, rồi tra `(booking_id, idempotency_key)` **trước** khi kiểm tra trạng thái terminal của booking:
     - Trùng key + trùng `request_hash` → trả lại `response_snapshot` đã lưu (kể cả `FAILED` trước đó hay `SUCCESS` cũ).
     - Trùng key + khác `request_hash` → `409 IDEMPOTENCY_CONFLICT`.
     - Key mới khi `FAILED`: ghi 1 dòng payment `FAILED`, giữ nguyên hold nếu còn hạn; khách thử lại phải dùng `idempotencyKey` mới.
     - Key mới khi `SUCCESS`: ghi payment `SUCCESS` (`paid_at`), chuyển `CONFIRMED` (`confirmed_at`, sinh `booking_code` khớp `^CF-[A-Z0-9]{10}$`), chuyển toàn bộ ghế sang `BOOKED` (xóa `hold_expires_at` ở `showtime_seats`) trong **cùng transaction**.

4. **Thống kê doanh thu & Bảng báo cáo (`D07`, `F04`):**
   - Khoảng thời gian `[from, to)` nửa mở theo biên ngày/tháng múi giờ **`Asia/Ho_Chi_Minh`** quy đổi sang UTC khi truy vấn `payments.paid_at`.
   - Chỉ tính các payment `SUCCESS`; gộp item theo từng booking xác nhận để không nhân trùng khi join attempt; `COUPLE` tính là **2 vé** (`SUM(capacity_snapshot)`).

---

## 6. Quy chuẩn Error Envelope & Mã lỗi HTTP (`F04`, `F09`, `F03`)

Mọi response lỗi trả về định dạng JSON thống nhất:

```json
{
  "error": {
    "code": "SEAT_CONFLICT",
    "message": "Thông báo lỗi tiếng Việt rõ nghĩa, không lộ stack trace hoặc thông tin DB."
  }
}
```

| HTTP Status | Mã lỗi chuẩn (`code`) | Ngữ cảnh sử dụng |
|---|---|---|
| `400` | `INVALID_JSON`, `VALIDATION_ERROR`, `DUPLICATE_SEAT_ID`, `CAPACITY_LIMIT` | JSON lỗi cú pháp (đã có ở `F09`), sai schema Zod, trùng `seatId` trong payload hoặc vượt 8 chỗ |
| `401` | `AUTH_REQUIRED`, `TOKEN_EXPIRED`, `INVALID_CREDENTIALS` | Thiếu/hết hạn Access hoặc Refresh Token, sai email/mật khẩu |
| `403` | `ROLE_FORBIDDEN`, `ACCOUNT_INACTIVE`, `OWNERSHIP_FORBIDDEN`, `CSRF_INVALID`, `EMAIL_NOT_VERIFIED` | Sai role (vd Admin đặt vé), tài khoản `LOCKED`, truy cập đơn người khác, sai CSRF/Origin, Google chưa verify email |
| `404` | `NOT_FOUND`, `SHOWTIME_NOT_FOUND`, `BOOKING_NOT_FOUND`, `MOVIE_NOT_FOUND`, `HALL_NOT_FOUND` | Endpoint hoặc tài nguyên không tồn tại (`NOT_FOUND` đã có ở `F09`) |
| `409` | `EMAIL_EXISTS`, `OAUTH_LINK_REQUIRED`, `SEAT_CONFLICT`, `ACTIVE_HOLD_EXISTS`, `HOLD_EXPIRED`, `SHOWTIME_CLOSED`, `BOOKING_STATE_CONFLICT`, `IDEMPOTENCY_CONFLICT`, `SCHEDULE_CONFLICT`, `HISTORY_RESTRICTED` | Email đã đăng ký, email trùng tài khoản thường chưa liên kết Google, ghế đã bị giữ/đặt, đang có hold ở suất đó, hold hết hạn, suất `INACTIVE`/đã chiếu, trạng thái booking không hợp lệ, `idempotencyKey` sai payload, trùng lịch 15 phút, xóa/sửa phá lịch sử |
| `413` / `415` | `BODY_TOO_LARGE`, `UNSUPPORTED_ENCODING`, `UNSUPPORTED_CHARSET` | Đã cấu hình sẵn trong `backend/src/middlewares/errors.ts` (`F09`) |
| `500` / `503` | `INTERNAL_ERROR`, `SERVICE_UNAVAILABLE` | Lỗi máy chủ hoặc PostgreSQL chưa sẵn sàng (`/health/ready`) |

---

## 7. Checklist nghiệm thu `F06`

- [x] Thành viên A và B rà soát xong các quy ước DTO, phòng/ghế `COUPLE`, `INACTIVE`, thứ tự khóa, `clock_timestamp()` và replay qua `PR #18`, `PR #19`, `PR #21`.
- [x] Migration & ràng buộc PostgreSQL tương ứng đã được kiểm chứng thực tế trên máy B (`Node 24.11.0`, `PostgreSQL 18.4`) và máy A (`Node 24.20.0`, `PostgreSQL 18.6`) ở `PR #24`.
- [x] Hai bên xác nhận PR `F06` vào `develop` và dùng làm căn cứ viết đặc tả OpenAPI (`F11`).

---

## 8. Hợp đồng tích hợp Phase 2 (`P2-00` — [Issue #34](https://github.com/MinhVy0502/CineFlow/issues/34))

### 8.1. Phân chia thư mục & module (`Backend` & `Frontend`)
- **Phần dùng chung (`P2-00`, cả hai giữ nguyên chuẩn):**
  - Backend: `src/common/api-error.ts`, `src/common/database.ts`, `src/common/transaction.ts`, `src/config/env.ts`, `src/middlewares/errors.ts`, `src/middlewares/auth.ts`, `src/middlewares/validate.ts`, `src/types/express.d.ts`.
  - Frontend: `src/lib/env.ts`, `src/lib/api-client.ts`, `src/routes/ProtectedRouteBoundary.tsx`, `src/layouts/{CustomerLayout,AdminLayout}.tsx`.
- **Module Member A (`FR-01`–`FR-10`):**
  - Backend: `src/modules/auth/*`, `src/modules/users/*`, `src/modules/movies/*`, `src/modules/halls/*`, `src/modules/seats/*`, `src/modules/showtimes/*`.
  - Frontend: `src/features/auth/*`, `src/features/users/*`, `src/features/movies/*`, `src/features/admin/AdminCatalogPages.tsx` (hoặc tách module tương ứng).
- **Module Member B (`FR-11`–`FR-19`):**
  - Backend: `src/modules/health/*`, `src/modules/booking/*`, `src/modules/payments/*`, `src/modules/tickets/*`, `src/modules/reports/*`.
  - Frontend: `src/features/booking/*`, `src/features/tickets/*`, `src/features/admin/AdminOperationsPages.tsx`, `src/features/admin/AdminDashboardPage.tsx`.

### 8.2. Chuỗi middleware, JWT claims & Retry Transaction (`A15-01`–`A15-06`)
- **Pipeline chuẩn cho route có bảo vệ:**
  `requireAllowedOrigin` *(trên cookie/auth mutations)* → `authenticate` → `authorizeRole(...roles)` → `validateBody` / `validateQuery` / `validateParams` → `controller` → `service`.
- **JWT Access claims (`A15-02`, `A15-03`):**
  - Signing algorithm cố định `HS256` (`alg` allowlist phía server, `typ: "JWT"` + payload `typ: "access"`), `iss: JWT_ISSUER`, `aud: JWT_AUDIENCE`, `sub: userId`, `role`, `familyId`, `exp` (`15 phút`), kiểm tra `clockTolerance: 0`.
  - Middleware `authenticate` kiểm tra user còn `ACTIVE` và `familyId` còn ít nhất một dòng `refresh_sessions` chưa `revoked_at` và còn hạn theo `clock_timestamp()` PostgreSQL; service nghiệp vụ tiếp tục recheck `ACTIVE` / ownership dưới lock giao dịch (`A15-05`).
- **Retry transaction (`A15-06`):** Dùng `withTransactionRetry(db, fn, { maxRetries: 2 })` trong `backend/src/common/transaction.ts`, **chỉ retry khi PostgreSQL trả SQLSTATE `40001` hoặc `40P01` sau khi `$transaction` đã rollback hoàn toàn**, tối đa `2` lần thử lại (`3` lần chạy tổng), vẫn tuân thủ thứ tự khóa `users → halls → showtimes → bookings → showtime_seats`.
- **Frontend API client:** `apiRequest` tự đính kèm `Authorization: Bearer <accessToken>`, `X-CSRF-Token` (khi cấu hình mutation CSRF), `credentials: "include"`, xử lý cancellation (`AbortError`) tách biệt `NETWORK_ERROR`, hỗ trợ `Blob`/`ArrayBuffer`, và thực hiện **single-flight refresh** khi gặp `401` (nhiều request song song chỉ gọi `POST /auth/refresh` 1 lần).
- **Seed `ADMIN` idempotent:** `backend/prisma/seed.ts` đọc biến cấu hình local (`ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`, `ADMIN_SEED_FULL_NAME`), hash bằng `argon2id` và chỉ upsert `ADMIN` khi biến local được khai báo (tuyệt đối không commit mật khẩu vào `.env.example` hay Git).

