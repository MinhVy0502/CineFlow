# CineFlow — Use Cases & Sitemap (`F03`)

- **Task:** `F03` — Liệt kê màn hình, Use Cases và Sitemap
- **Owner:** Member A (`MinhVy0502`) | **Reviewer:** Member B (`minhhuy5462`)
- **Tài liệu tham chiếu:** `SRS v1.0`, [decisions.md](./decisions.md) (`D01`–`D09`, ranh giới `showtime_seats`)
- **Ngày tạo:** `2026-11-30`

---

## 1. Actors & Phân quyền hệ thống

> **Nguyên tắc bắt buộc (`NFR-02`, `D06`):** Backend luôn xác thực JWT (`Bearer` access token), kiểm tra role và quyền sở hữu tài nguyên. Route guard ở Frontend chỉ phục vụ trải nghiệm người dùng (UX), không thay thế kiểm tra ở Backend.

| Actor | Định nghĩa | Quyền tổng quát | Ràng buộc đã chốt (`D03`, `D06`) |
|---|---|---|---|
| **Guest** | Người dùng chưa đăng nhập *(không phải role lưu trong DB)* | Xem danh sách/chi tiết phim đang công bố, xem suất chiếu khả dụng, xem sơ đồ trạng thái ghế, đăng ký, đăng nhập (Email/Password hoặc Google). | Không thể giữ ghế, thanh toán, xem lịch sử vé hay sửa hồ sơ. |
| **Customer** | Tài khoản có `role = CUSTOMER`, trạng thái `ACTIVE` | Toàn bộ quyền của Guest + xem/sửa hồ sơ cá nhân, giữ ghế (`5 phút`, tối đa `8` chỗ ngồi theo `capacity`), hủy hold/chưa thanh toán, thanh toán mô phỏng (`SUCCESS` / `FAILED`), xem lịch sử/chi tiết vé và Booking Code của chính mình. | Không xem/hủy booking của Customer khác; không truy cập `/admin/*`; tài khoản bị khóa bị thu hồi mọi refresh session và chặn truy cập. |
| **Admin** | Tài khoản có `role = ADMIN`, trạng thái `ACTIVE` *(khởi tạo qua seed an toàn, không cho tự đăng ký)* | Xem/sửa hồ sơ cá nhân của mình; truy cập Admin Portal (`/admin/*`) để quản lý phim, phòng & sơ đồ ghế, suất chiếu, tài khoản (khóa/mở khóa), theo dõi booking và thống kê doanh thu mô phỏng. | Theo **`D06`**: **`ADMIN` không đặt vé** bằng tài khoản Admin. Không bypass quy tắc nghiệp vụ thanh toán/hủy vé. |

---

## 2. Sitemap ứng dụng (Customer Portal & Admin Portal)

### 2.1. Sơ đồ điều hướng tổng thể (Mermaid)

```mermaid
flowchart TD
    subgraph CustomerPortal["Customer Portal — Dark Cinematic Theme"]
        HOME["/ — Trang chủ & Danh sách phim"]
        MOVIEDETAIL["/movies/:id — Chi tiết phim & Lịch chiếu"]
        LOGIN["/login — Đăng nhập (Email / Google)"]
        REGISTER["/register — Đăng ký tài khoản"]
        SEATS["/showtimes/:id/seats — Chọn ghế (REST refresh)"]
        CHECKOUT["/checkout/:bookingId — Thanh toán mô phỏng & Đếm ngược 5 phút"]
        BOOKINGS["/bookings — Lịch sử vé của tôi"]
        BOOKINGDETAIL["/bookings/:id — Chi tiết vé & Mã Booking Code"]
        PROFILE["/profile — Hồ sơ cá nhân"]

        HOME --> MOVIEDETAIL
        HOME --> LOGIN
        HOME --> REGISTER
        HOME --> BOOKINGS
        HOME --> PROFILE
        LOGIN <--> REGISTER
        MOVIEDETAIL --> SEATS
        SEATS -->|"Chưa đăng nhập"| LOGIN
        SEATS -->|"POST /bookings/hold (Customer)"| CHECKOUT
        CHECKOUT -->|"Thanh toán SUCCESS"| BOOKINGDETAIL
        CHECKOUT -->|"Hủy hold / Hết hạn"| SEATS
        BOOKINGS --> BOOKINGDETAIL
    end

    subgraph AdminPortal["Admin Portal — Light Theme"]
        ADASH["/admin — Tổng quan Dashboard"]
        AMOVIES["/admin/movies — Quản lý Phim"]
        AHALLS["/admin/halls — Quản lý Phòng & Sơ đồ Ghế"]
        ASHOW["/admin/showtimes — Quản lý Suất chiếu & Giá"]
        AUSERS["/admin/users — Quản lý Tài khoản"]
        ABOOKINGS["/admin/bookings — Quản lý Booking"]
        AREVENUE["/admin/revenue — Báo cáo Doanh thu mô phỏng"]

        ADASH --> AMOVIES
        ADASH --> AHALLS
        ADASH --> ASHOW
        ADASH --> AUSERS
        ADASH --> ABOOKINGS
        ADASH --> AREVENUE
    end

    LOGIN -->|"Role = ADMIN"| ADASH
    LOGIN -->|"Role = CUSTOMER"| HOME
```

### 2.2. Bảng định tuyến (Route Map) đầy đủ

#### A. Customer Portal (`CustomerLayout` — Dark Cinematic)

| Route | Trang / Chức năng | Truy cập | FR liên quan | Owner chính |
|---|---|---|---|---|
| `/` | Trang chủ, danh sách/tìm kiếm phim đang công bố | Public | `FR-06` | A |
| `/movies/:id` | Chi tiết phim & lọc suất chiếu theo ngày | Public | `FR-06`, `FR-10` | A |
| `/login` | Đăng nhập Email/Password + nút Google Login | Public (chưa login) | `FR-02`, `FR-03` | A |
| `/register` | Đăng ký tài khoản Customer (`CUSTOMER`) | Public (chưa login) | `FR-01` | A |
| `/showtimes/:id/seats` | Sơ đồ & trạng thái ghế theo suất, giữ ghế | Public xem / Customer giữ ghế | `FR-11`, `FR-12` | B *(FE/API ghế)* |
| `/checkout/:bookingId` | Xác nhận đơn hold, đếm ngược 5 phút, chọn kết quả mock payment | Customer (chủ booking) | `FR-13`, `FR-14`, `FR-15` | B |
| `/bookings` | Danh sách lịch sử đặt vé của tôi | Customer | `FR-16` | B |
| `/bookings/:id` | Chi tiết vé, trạng thái, danh sách ghế & Booking Code | Customer (chủ booking) | `FR-15`, `FR-16` | B |
| `/profile` | Xem & cập nhật hồ sơ cá nhân | Auth (`CUSTOMER` / `ADMIN`) | `FR-04` | A |

> *Ghi chú luồng Google OAuth (`D03` / `FR-03`):* Callback phía Backend nằm tại `/api/v1/auth/google/callback`; sau khi xác minh PKCE & `email_verified` ở server, Backend điều hướng về route frontend (vd: `/login` hoặc handler `/auth/callback` tùy chốt chi tiết ở `F06`/`F11`) kèm trạng thái phiên hợp lệ.

#### B. Admin Portal (`AdminLayout` — Light Theme)

| Route | Trang / Chức năng | Truy cập | FR liên quan | Owner chính |
|---|---|---|---|---|
| `/admin` | Dashboard tổng quan doanh thu, vé, phim, suất, booking | Admin | `FR-19` | B |
| `/admin/movies` | Danh sách, tạo, sửa, ngừng hoạt động phim | Admin | `FR-07` | A |
| `/admin/halls` | Danh sách, tạo/sửa phòng chiếu & trình chỉnh sửa sơ đồ ghế (`STANDARD`, `VIP`, `COUPLE`) *(mở chi tiết theo phòng trên drawer/trang con thuộc hall)* | Admin | `FR-08` | A |
| `/admin/showtimes` | Danh sách, tạo/sửa/ngừng bán suất chiếu & giá gốc (`base_price`) | Admin | `FR-09` | A |
| `/admin/users` | Danh sách, tìm kiếm, khóa / mở khóa tài khoản | Admin | `FR-05` | A |
| `/admin/bookings` | Danh sách, lọc, xem chi tiết booking (chỉ đọc/theo dõi quy chuẩn) | Admin | `FR-17` | B |
| `/admin/revenue` | Báo cáo doanh thu mô phỏng theo khoảng ngày/tháng (`Asia/Ho_Chi_Minh`) | Admin | `FR-18` | B |

> *Ghi chú phạm vi MVP (`D02`):* Bảng phụ phí loại ghế (`seat_type_surcharges`) dùng dữ liệu seed mặc định ở PostgreSQL, **không bổ sung màn hình Admin CRUD phụ phí** trong phạm vi MVP hiện tại.

---

## 3. Danh sách Use Cases chi tiết (`FR-01`–`FR-19`)

### Nhóm 1 — Xác thực & Hồ sơ tài khoản (Member A)

| ID | FR | Tên Use Case | Actor | Route | Luồng chính & Ràng buộc nghiệp vụ | Nhánh lỗi chính |
|---|---|---|---|---|---|---|
| **UC-01** | `FR-01` (P0) | Đăng ký tài khoản | Guest | `/register` | Nhập họ tên, email, mật khẩu → chuẩn hóa email (lowercase/trim) → hash mật khẩu bằng **Argon2id** → tạo user role `CUSTOMER`. Không cho tự chọn role `ADMIN`. | Email đã tồn tại (`409`); dữ liệu không hợp lệ (`400`). |
| **UC-02** | `FR-02` (P0) | Đăng nhập, Refresh & Đăng xuất | Guest / Auth | `/login`, Header | **Login:** kiểm tra email/mật khẩu & user chưa bị khóa → cấp Access Token (`15m`, memory FE) + Refresh Token (`7d`, `HttpOnly` cookie, lưu hash vào `refresh_sessions`).<br>**Refresh:** rotation tạo refresh token mới, thu hồi token cũ.<br>**Logout:** revoke session hiện tại & xóa cookie. | Sai thông tin đăng nhập (`401`); tài khoản bị khóa (`403`); refresh token hết hạn/đã bị thu hồi (`401`). |
| **UC-03** | `FR-03` (P0) | Đăng nhập Google (OAuth) | Guest | `/login` | Thực hiện **Authorization Code + PKCE** qua Backend → xác minh issuer, audience, expiry, `state`/`nonce` và `email_verified = true` → đăng nhập hoặc tạo user mới + liên kết `oauth_accounts`. **Không tự động gộp** với tài khoản email+password trùng email chưa xác nhận liên kết (`D03`). | Thiếu `email_verified` (`403`); email trùng tài khoản thường chưa cho phép gộp (`409`); lỗi xác thực OAuth (`401`). |
| **UC-04** | `FR-04` (P1) | Xem & sửa hồ sơ cá nhân | Customer / Admin | `/profile` | Xem thông tin tài khoản hiện tại (`id`, `name`, `email`, `role`, `status`); cập nhật trường cho phép (như `name`). Không cho tự đổi `role` hay `status`. | Chưa đăng nhập (`401`); dữ liệu sai format (`400`). |
| **UC-05** | `FR-05` (P1) | Admin quản lý tài khoản | Admin | `/admin/users` | Xem danh sách phân trang, tìm kiếm theo tên/email; khóa hoặc mở khóa tài khoản. Khi khóa tài khoản: **revoke toàn bộ `refresh_sessions`** và middleware chặn các request từ tài khoản khóa (`D06`). | Không đủ quyền Admin (`403`); không tự khóa chính mình (quy ước an toàn); user không tồn tại (`404`). |

### Nhóm 2 — Phim, Phòng, Ghế & Suất chiếu (Member A)

| ID | FR | Tên Use Case | Actor | Route | Luồng chính & Ràng buộc nghiệp vụ | Nhánh lỗi chính |
|---|---|---|---|---|---|---|
| **UC-06** | `FR-06` (P0) | Xem danh sách & chi tiết phim | Guest / Customer / Admin | `/`, `/movies/:id` | Hiển thị danh sách phim đã công bố (poster, tiêu đề, thời lượng, mô tả, trạng thái). Xem chi tiết phim. Có đầy đủ trạng thái loading/empty/error. | Phim không tồn tại hoặc chưa công bố (`404`); lỗi kết nối API. |
| **UC-07** | `FR-07` (P0) | Admin quản lý phim (CRUD) | Admin | `/admin/movies` | Tạo/sửa/ngừng công bố phim (validate tên, thời lượng `> 0`, trạng thái). **Không xóa cứng** hoặc sửa phá dữ liệu phim đã có suất chiếu/booking lịch sử (`D04`). | Thời lượng/dữ liệu sai (`400`); xóa phim đang có lịch chiếu/booking (`409`). |
| **UC-08** | `FR-08` (P0) | Admin quản lý phòng & sơ đồ ghế | Admin | `/admin/halls` | Tạo/sửa phòng chiếu; thiết lập sơ đồ ghế gồm 3 loại `STANDARD` (`capacity = 1`), `VIP` (`capacity = 1`), `COUPLE` (`capacity = 2`, 1 bản ghi `seats` đại diện 1 cặp — `D01`). Định danh `(row_label, seat_number)` duy nhất trong phòng; không trùng vị trí vật lý; không sửa/xóa phá booking cũ (dùng ngừng hoạt động). | Trùng mã ghế trong phòng (`409`); phòng đang có suất/booking không được phá sơ đồ (`409`); sai input (`400`). |
| **UC-09** | `FR-09` (P0) | Admin quản lý suất chiếu & giá | Admin | `/admin/showtimes` | Chọn phim, phòng, `starts_at` (nhập/hiển thị `Asia/Ho_Chi_Minh`, lưu DB `UTC`), `base_price` (VND nguyên `>= 0`). Backend tính `ends_at = starts_at + duration_minutes`, kiểm tra trong transaction **không chồng lịch và đảm bảo nghỉ tối thiểu 15 phút** trước & sau với các suất cùng phòng. Khi tạo suất mới, **A khởi tạo luôn tập `showtime_seats`** trạng thái `AVAILABLE`. Không sửa giá/phòng hoặc xóa cứng suất đã có booking (`D04`). | Trùng lịch hoặc thiếu 15 phút nghỉ (`409`); sửa/xóa suất đã có booking (`409`); thời gian/giá không hợp lệ (`400`). |
| **UC-10** | `FR-10` (P0) | Customer xem & chọn suất chiếu | Guest / Customer | `/movies/:id` | Xem danh sách suất chiếu theo phim, lọc theo ngày (`Asia/Ho_Chi_Minh`). Chỉ hiển thị suất còn khả dụng để đặt (`starts_at > now` và chưa bị ngừng bán — `D04`). Bấm vào suất chuyển sang `/showtimes/:id/seats`. | Không có suất nào khả dụng trong ngày → hiển thị empty state rõ ràng. |

### Nhóm 3 — Chọn ghế, Giữ ghế, Mock Payment & Vé (Member B — phần A cần review route/contract)

| ID | FR | Tên Use Case | Actor | Route | Luồng chính & Ràng buộc nghiệp vụ | Nhánh lỗi chính |
|---|---|---|---|---|---|---|
| **UC-11** | `FR-11` (P0) | Xem sơ đồ & trạng thái ghế theo suất | Guest / Customer | `/showtimes/:id/seats` | Gọi `GET /api/v1/showtimes/:id/seats` (áp dụng `lazy expiration` trước khi trả kết quả). Hiển thị sơ đồ ghế kèm trạng thái (`AVAILABLE`, `HELD`, `BOOKED`, `DISABLED`), giá từng loại ghế (lấy từ `base_price` + `seat_type_surcharges` — với `COUPLE`: `2 × base_price + surcharge_COUPLE`), nút làm mới sơ đồ. Không trả ID người đang giữ ghế. | Suất đã bắt đầu/ngừng bán (`409`/`404`); lỗi tải API. |
| **UC-12** | `FR-12` (P0) | Giữ ghế trong 5 phút | Customer *(không cho Guest hoặc Admin — `D06`)* | `/showtimes/:id/seats` → `/checkout/:bookingId` | Chọn 1 hoặc nhiều ghế `AVAILABLE`, tổng `capacity <= 8` (`COUPLE` tính 2 chỗ — `D01`). Bấm tiếp tục gửi `POST /api/v1/bookings/hold`. Backend dùng transaction + row locking: nếu tất cả hợp lệ → chuyển ghế sang `HELD`, tạo booking `PENDING` hạn 5 phút (theo giờ server/DB), snapshot giá/capacity vào `booking_items`, chuyển sang `/checkout/:bookingId`. Nếu 1 ghế không hợp lệ → rollback toàn bộ (all-or-nothing). | Guest chưa login → điều hướng `/login`; Admin cố đặt vé → `403` (`D06`); vượt quá 8 chỗ (`400`); 1 hoặc nhiều ghế đã bị giữ/đặt (`409 SEAT_CONFLICT`); suất đã bắt đầu (`409`). |
| **UC-13** | `FR-13` (P0) | Hủy giữ ghế (Hold chưa thanh toán) | Customer (chủ booking) | `/checkout/:bookingId`, `/bookings/:id` | Chủ booking bấm Hủy trước khi thanh toán → chuyển booking `PENDING` sang `CANCELLED` và trả các ghế `HELD` thuộc booking đó về `AVAILABLE`. **Không hủy được** booking đã `CONFIRMED`. | Không phải chủ booking (`403`); booking đã `CONFIRMED` hoặc `EXPIRED` (`409`). |
| **UC-14** | `FR-14` (P0) | Thanh toán mô phỏng (Mock Payment) | Customer (chủ booking) | `/checkout/:bookingId` | Trên màn hình checkout hiển thị đếm ngược 5 phút (UI) + tóm tắt đơn + lựa chọn tình huống mô phỏng **`SUCCESS`** hoặc **`FAILED`** (không nhập thẻ thật). Gửi `POST /api/v1/bookings/:id/payments` kèm `idempotencyKey`. Server kiểm tra hold còn hạn & đúng chủ sở hữu. Nếu `FAILED`: ghi nhận attempt thất bại, **cho phép thử lại** nếu hold còn hạn (`D05`). | Request lặp cùng `idempotencyKey` → trả kết quả idempotent (không ghi tiền 2 lần); hold đã hết hạn dù UI còn giờ (`409`); booking không ở trạng thái `PENDING` (`409`); sai chủ sở hữu (`403`). |
| **UC-15** | `FR-15` (P0) | Xác nhận booking & nhận Booking Code | Customer (chủ booking) | `/checkout/:bookingId` → `/bookings/:id` | Khi payment mô phỏng `SUCCESS` trong transaction: chuyển booking thành `CONFIRMED`, chuyển ghế thành `BOOKED`, sinh `booking_code` duy nhất (partial unique index đảm bảo tối đa 1 payment `SUCCESS`/booking). Hiển thị màn hình kết quả & mã Booking Code. | Thanh toán sau khi hold hết hạn (`409`); lỗi xung đột giao dịch. |
| **UC-16** | `FR-16` (P0) | Xem lịch sử & chi tiết vé | Customer | `/bookings`, `/bookings/:id` | Xem danh sách các booking của bản thân (lọc theo trạng thái `PENDING`, `CONFIRMED`, `CANCELLED`, `EXPIRED`); bấm vào từng mục xem chi tiết phim, phòng, giờ chiếu (`Asia/Ho_Chi_Minh`), ghế đã đặt, tổng tiền VND và `booking_code` (nếu `CONFIRMED`). | Truy cập booking của người khác (`403`); không tồn tại (`404`). |

### Nhóm 4 — Quản lý Booking, Doanh thu & Dashboard Admin (Member B — phần A cần review route/contract)

| ID | FR | Tên Use Case | Actor | Route | Luồng chính & Ràng buộc nghiệp vụ | Nhánh lỗi chính |
|---|---|---|---|---|---|---|
| **UC-17** | `FR-17` (P1) | Admin theo dõi & lọc booking | Admin | `/admin/bookings` | Xem danh sách booking phân trang, lọc theo trạng thái / suất chiếu / khoảng ngày; xem chi tiết booking & lịch sử thanh toán mô phỏng. Không cung cấp thao tác bypass thanh toán hay hủy vé `CONFIRMED`. | Không đủ quyền Admin (`403`). |
| **UC-18** | `FR-18` (P1) | Thống kê doanh thu mô phỏng | Admin | `/admin/revenue` | Chọn khoảng thời gian `from`–`to` và kiểu gom nhóm `groupBy = day | month` (`Asia/Ho_Chi_Minh`). Hiển thị `totalRevenue` (tổng VND của payment `SUCCESS`), `confirmedBookings`, `totalTickets` (**`COUPLE` tính 2 vé — `D07`**) và bảng chi tiết theo ngày/tháng. Luôn ghi chú rõ đây là **doanh thu mô phỏng**. | Khoảng ngày `from > to` hoặc sai định dạng (`400`); không đủ quyền Admin (`403`). |
| **UC-19** | `FR-19` (P1) | Admin Dashboard tổng quan | Admin | `/admin` | Hiển thị các chỉ số tổng quan thực tế từ DB: tổng doanh thu mô phỏng, số vé bán ra, tổng booking `CONFIRMED`, số phim/suất chiếu đang hoạt động và bảng booking gần đây. | Không đủ quyền Admin (`403`); lỗi tải dữ liệu. |

---

## 4. Điểm giao nhau cần Member B review (`F03` → `F06`)

Theo tiêu chí nghiệm thu của `F03`, nhờ Member B (`minhhuy5462`) kiểm tra đặc biệt các đường dẫn và luồng giao nhau sau trước khi sang Ngày 2:
1. Chuỗi đường dẫn Customer booking flow: `/movies/:id` → `/showtimes/:id/seats` → `/checkout/:bookingId` → `/bookings/:id` & `/bookings`.
2. Hành vi chặn `ADMIN` không cho đặt vé tại `/showtimes/:id/seats` và `POST /api/v1/bookings/hold` (`D06`).
3. Các route Admin do B phụ trách dữ liệu: `/admin`, `/admin/bookings`, `/admin/revenue`.
4. Ranh giới `D02`: Không có trang `/admin/surcharges` trong MVP (dùng dữ liệu seed `seat_type_surcharges`).
