# CineFlow — Quy Chuẩn Giao Diện & Design Tokens (`F03`)

- **Task:** `F03` — Quy chuẩn UI (`docs/ui-conventions.md`)
- **Owner:** Member A (`MinhVy0502`) | **Reviewer:** Member B (`minhhuy5462`)
- **Tech stack:** React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Cách triển khai:** Code UI trực tiếp (không cần Figma); thống nhất hệ token chung để không xung đột giữa hai theme.
- **Ngày tạo:** `2026-11-30`

---

## 1. Chiến lược 2 Theme độc lập (Customer vs Admin)

Để hai giao diện khác hẳn về sắc thái nhưng **không bị xung đột CSS**, sử dụng 2 class scope ở layout gốc:
- `CustomerLayout` bọc trong `<div className="theme-customer ...">`
- `AdminLayout` bọc trong `<div className="theme-admin ...">`

Tất cả component `shadcn/ui` dùng chung biến CSS ngữ nghĩa (`--background`, `--foreground`, `--card`, `--primary`, `--muted`, `--border`, `--destructive`...), nên khi điều hướng qua lại giữa `/...` và `/admin/...`, màu sắc tự chuyển đổi sạch sẽ.

### 1.1. Customer Theme — **Dark Cinematic** *(theo UI đã thống nhất A & B)*

| Token / Vai trò | Giá trị đề xuất (Hex) | Mục đích sử dụng |
|---|---|---|
| `--background` | `#0B0F19` | Nền chính toàn trang (xanh đen sâu điện ảnh) |
| `--card` / `--surface` | `#131826` | Nền card phim, cột stepper, bảng chọn ghế, panel `Your Selection` |
| `--surface-elevated` | `#1C2336` | Nền pill điều hướng, ô ghế trống, item hover |
| `--foreground` | `#F8FAFC` | Chữ tiêu đề và nội dung chính (tương phản cao) |
| `--muted-foreground` | `#94A3B8` | Chữ phụ (thời lượng, mô tả, nhãn thông tin) |
| `--primary` | `#FF4D2E` *(Cinema Ember; gradient `#FF4D2E → #F97316` cho CTA)* | Nút CTA chính ("Đặt vé", "Giữ ghế & Thanh toán"), ghế đang chọn, bước active |
| `--primary-foreground` | `#FFFFFF` | Chữ trên nút `--primary` |
| `--accent` / Gold | `#F59E0B` *(Cinema Gold)* | Ghế `VIP` (kèm icon vương miện), badge nổi bật, đếm ngược |
| `--border` | `#262F45` | Viền mảnh card, input, bảng, pill |
| `--destructive` | `#EF4444` | Lỗi, hủy hold, hết hạn |

### 1.2. Admin Theme — **Light**

| Token / Vai trò | Giá trị đề xuất (Hex) | Mục đích sử dụng |
|---|---|---|
| `--background` | `#F8FAFC` | Nền chính khu vực nội dung quản trị |
| `--card` / `--surface` | `#FFFFFF` | Nền card thống kê, form, bảng dữ liệu |
| `--sidebar` | `#FFFFFF` | Nền sidebar trái & topbar |
| `--foreground` | `#0F172A` | Chữ chính (độ rõ cao khi đọc số liệu/bảng) |
| `--muted-foreground` | `#475569` | Nhãn cột, mô tả phụ |
| `--primary` | `#2563EB` *(Admin Blue)* | Nút thao tác chính ("Tạo phim", "Thêm suất", "Lọc") |
| `--primary-foreground` | `#FFFFFF` | Chữ trên nút `--primary` |
| `--border` | `#E2E8F0` | Viền bảng, input, phân cách sidebar |
| `--destructive` | `#DC2626` | Khóa tài khoản, ngừng hoạt động, lỗi |

---

## 2. Typography, Spacing & Định dạng dữ liệu

### 2.1. Font & Kích thước chữ
- **Font chính (UI/Nội dung):** `Inter`, `system-ui`, `-apple-system`, `sans-serif` (hỗ trợ đầy đủ tiếng Việt có dấu).
- **Font Monospace:** `JetBrains Mono`, `ui-monospace`, `monospace` — bắt buộc dùng cho **Booking Code**, **mã ghế (`A1`, `J1-J2`)**, **đồng hồ đếm ngược (`04:59`)** và có thể dùng `tabular-nums` cho cột tiền/số lượng để thẳng hàng.

| Cấp chữ | Size / Weight | Dùng cho |
|---|---|---|
| Page Title (`h1`) | `24px–30px` (`text-2xl` / `text-3xl`), `font-bold` | Tên phim (Customer), tiêu đề trang Admin |
| Section Title (`h2`) | `18px–20px` (`text-lg` / `text-xl`), `font-semibold` | Khối lịch chiếu, sơ đồ ghế, bảng thống kê |
| Card / Subheading (`h3`) | `16px` (`text-base`), `font-semibold` | Tiêu đề card phim, tiêu đề modal |
| Body | `14px` (`text-sm`), `font-normal`, `leading-relaxed` | Mô tả, bảng dữ liệu, nội dung form |
| Caption / Label | `12px` (`text-xs`), `font-medium` | Nhãn trạng thái, chú giải ghế, helper text |

### 2.2. Spacing, Layout Grid & Khung màn hình Customer đã chốt
- **Customer Portal:** Container rộng tối đa `1360px` (`max-w-[1360px] mx-auto px-4 md:px-6`), khoảng cách giữa các khối `20px–24px`.
  - **Topbar Customer:** Logo **`CineFlow`**, nhóm pill điều hướng chỉ giữ mục thuộc phạm vi SRS (`Phim`, `Lịch chiếu` / `Vé của tôi`), ô tìm kiếm phim *(chỉ tìm phim, không tìm nhiều rạp)*, và cụm tài khoản (`Hồ sơ` / `Đăng nhập` / `Đăng ký`).
  - **Khung 3 cột cho luồng đặt vé (`/showtimes/:id/seats`, `/checkout/:bookingId`):**
    1. **Cột trái (`240px–280px` trên desktop):** Stepper **4 bước** (`1. Chọn phim` → `2. Chọn suất chiếu` → `3. Chọn ghế` → `4. Thanh toán`) + Card thông tin phim tóm tắt (poster, tiêu đề, thời lượng, mô tả).
    2. **Cột giữa (chính):** Banner phim/suất chiếu (ngày, giờ, tên phòng chiếu) + Khối chọn ghế (dải cong `SCREEN` ánh đỏ + lưới ghế theo hàng `A, B, C...` + Legend bên dưới + nút `Làm mới trạng thái ghế`).
    3. **Cột phải (`300px–340px` — `Lựa chọn của bạn / Your Selection`):** Tóm tắt phim, ngày/giờ/phòng, danh sách chip ghế đã chọn (`x / 8 chỗ`), bảng tính giá **VND** chi tiết, tổng tiền và nút CTA chính.
- **Admin Portal:** Sidebar cố định rộng `240px–256px` trên desktop (thu gọn thành drawer/sheet trên mobile/tablet), topbar cao `56px–64px`, padding vùng nội dung `16px–24px`.
- **Radius chuẩn:** `rounded-xl` / `rounded-lg` (`8px–12px`) cho card/panel, `rounded-full` cho pill điều hướng topbar, `rounded-md` (`6px`) cho button/input/ghế.

### 2.3. Quy chuẩn hiển thị Tiền tệ & Thời gian (`D02`, `D07`)
- **Tiền tệ:** Luôn là **VND số nguyên**, format bằng `Intl.NumberFormat('vi-VN')` kèm ký hiệu `₫` hoặc `đ` (ví dụ: `90.000 ₫`, `180.000 ₫`). Không hiển thị số thập phân.
- **Thời gian:** Backend lưu và trả `ISO 8601` (`UTC`); Frontend luôn format hiển thị theo múi giờ **`Asia/Ho_Chi_Minh` (`+07:00`)**:
  - Ngày: `DD/MM/YYYY` (ví dụ: `30/11/2026`)
  - Giờ chiếu: `HH:mm` (ví dụ: `19:30`)
  - Timestamp chi tiết: `DD/MM/YYYY HH:mm`

---

## 3. Quy chuẩn Component dùng chung (`shadcn/ui`)

### 3.1. Button
- **Variants:**
  - `default` (`primary`): Hành động chính (1 nút chính rõ ràng trên mỗi màn hình/form).
  - `secondary` / `outline`: Hành động phụ ("Quay lại", "Làm mới sơ đồ ghế", "Hủy bỏ").
  - `ghost`: Điều hướng topbar/menu hoặc action nhẹ trong bảng.
  - `destructive`: Hành động có rủi ro ("Hủy giữ ghế", "Khóa tài khoản", "Ngừng chiếu").
- **Quy tắc chống click đúp:** Khi đang gửi request (`POST /bookings/hold`, `POST /bookings/:id/payments`, tạo phim/suất), nút phải chuyển `disabled = true` + hiển thị spinner và text trạng thái (vd: `"Đang giữ ghế..."`, `"Đang xử lý..."`).

### 3.2. Form & Input
- Mọi input phải có `<label htmlFor="...">` rõ ràng (không chỉ dùng `placeholder` thay label — `NFR-05`).
- Validate phía client bằng `Zod` để phản hồi nhanh, nhưng luôn xử lý lỗi trả về từ Backend (`400` / `409`).
- Lỗi từng trường hiển thị ngay dưới input bằng chữ đỏ rõ ràng (`text-xs text-destructive`); lỗi cấp form (vd: sai mật khẩu, xung đột lịch chiếu 15 phút) hiển thị banner Alert ở đầu form.

### 3.3. Table (Admin & Lịch sử vé)
- Bảng Admin hỗ trợ thanh tìm kiếm/lọc phía trên và phân trang phía dưới (`NFR-08`).
- Cột số liệu / tiền VND căn phải (`text-right tabular-nums`), cột trạng thái dùng `Badge`, cột hành động căn phải.
- Trên màn hình hẹp (`< 768px`), bọc bảng trong container `overflow-x-auto` để không vỡ layout.

### 3.4. Badge trạng thái nghiệp vụ

| Nhóm | Giá trị | Màu gợi ý | Nhãn tiếng Việt hiển thị |
|---|---|---|---|
| **Booking** | `PENDING` | Vàng/Cam (`amber`) | Đang giữ ghế |
| **Booking** | `CONFIRMED` | Xanh lá (`emerald`) | Đã xác nhận |
| **Booking** | `CANCELLED` | Xám (`slate`) | Đã hủy |
| **Booking** | `EXPIRED` | Đỏ nhạt (`rose`) | Hết hạn |
| **Payment** | `SUCCESS` | Xanh lá (`emerald`) | Thành công |
| **Payment** | `FAILED` | Đỏ (`red`) | Thất bại |
| **Account** | `ACTIVE` | Xanh lá (`emerald`) | Hoạt động |
| **Account** | `LOCKED` | Đỏ (`red`) | Đã khóa |

---

## 4. Quy chuẩn Sơ đồ Ghế & Trạng thái Ghế (`NFR-05`, `D01`)

> **Quy tắc bắt buộc:** Không chỉ dựa vào màu sắc để phân biệt trạng thái hoặc loại ghế. Mỗi ô ghế phải có **màu + viền/hình dạng + nhãn/icon + `aria-label` rõ ràng** và đi kèm **Chú giải (Legend)**.

### 4.1. Phân biệt 3 loại ghế (`STANDARD`, `VIP`, `COUPLE`)

| Loại ghế | `capacity` | Biểu diễn trên sơ đồ | Công thức giá hiển thị |
|---|---|---|---|
| **STANDARD** | `1` | Ô đơn chuẩn (`1 cột`), nền tối `#1C2336`, viền mảnh | `base_price + surcharge_STANDARD` |
| **VIP** | `1` | Ô đơn (`1 cột`), sắc vàng hổ phách (`#F59E0B`) + **icon vương miện (`Crown`)** *(theo UI mẫu đã chốt)* | `base_price + surcharge_VIP` |
| **COUPLE** | `2` | **Ô rộng gấp đôi (`2 cột` liền nhau)**, viền bo cặp + biểu tượng đôi / nhãn `(2 chỗ)` | `2 × base_price + surcharge_COUPLE` |

- Ghế `COUPLE` luôn được chọn và bỏ chọn **nguyên cặp** (1 lần click chọn `1` ghế đôi tính là **`+2` chỗ** vào giới hạn `8` chỗ ngồi tối đa).

### 4.2. Năm trạng thái hiển thị của ô ghế

| Trạng thái | Màu & Viền (Dark Cinematic) | Ký hiệu / Icon kèm theo | Tương tác & `aria-label` mẫu |
|---|---|---|---|
| **AVAILABLE** *(Trống)* | Nền tối `#1C2336`, viền sáng `#334155` *(hoặc sắc vàng `#F59E0B` + vương miện với VIP)* | Mã ghế (`A1`, `E11`, `J1-J2`) | Click được; `aria-label="Ghế A1, Thường, Trống, 70.000 đồng"` |
| **SELECTED** *(Đang chọn)* | Nền nổi `#FF4D2E` (`#FF4D2E → #F97316`), chữ trắng, viền sáng `#FB923C` | Mã ghế + icon dấu tích `✓` | Click để bỏ chọn; `aria-label="Ghế A1, Đang chọn"` |
| **HELD** *(Đang được giữ)* | Nền hổ phách nhạt/viền nét đứt `#D97706`, độ mờ trung bình | Icon đồng hồ `⏳` + chữ mờ | Disabled (không click được); không lộ tên/ID người giữ |
| **BOOKED** *(Đã đặt)* | Nền xám đậm `#334155` / `#1E293B`, opacity thấp, viền tối | Icon khóa/gạch chéo `✕` | Disabled (không click được) |
| **DISABLED** *(Ngừng dùng)* | Nền rất mờ + gạch chéo | Icon `—` / Ẩn hoặc khóa | Disabled |

### 4.3. Bố cục màn hình Chọn ghế (`/showtimes/:id/seats`) & Checkout (`/checkout/:bookingId`)
- **Cột trái (Desktop):** Stepper **4 bước** (`1. Chọn phim` → `2. Chọn suất chiếu` → `3. Chọn ghế` → `4. Thanh toán`) + Card thông tin phim tóm tắt (poster, tiêu đề, thời lượng, mô tả).
- **Cột giữa:** Banner thông tin phim/suất chiếu (ngày, giờ `Asia/Ho_Chi_Minh`, tên phòng chiếu), phía dưới là dải cong **`SCREEN`** ánh đỏ, lưới sơ đồ ghế theo hàng (`A–J`), Legend phía dưới gồm đúng các mục hợp lệ (`Trống`, `Đang chọn`, `Đang giữ`, `Đã đặt`, `VIP`, `Ghế đôi 2 chỗ`), và nút **`Làm mới trạng thái ghế`**.
- **Trên mobile:** Vùng sơ đồ ghế đặt trong khung cuộn ngang mượt (`overflow-x-auto`) để giữ thẳng hàng các cột ghế; cột tóm tắt đặt cố định hoặc xếp bên dưới gọn gàng.
- **Cột phải (`Lựa chọn của bạn / Your Selection`):** Hiển thị thông tin phim, ngày, giờ, phòng chiếu, chip danh sách ghế đã chọn, bộ đếm chỗ ngồi **`x / 8 chỗ`**, bảng tính giá từng hạng mục bằng **VND số nguyên**, tổng tiền và nút CTA gradient cam-đỏ **`Giữ ghế & Thanh toán`**.
- **Màn hình `/checkout/:bookingId`:** Giữ khung 3 cột/tổng quan tương đồng; hiển thị **đồng hồ đếm ngược 5 phút** (`MM:SS`, chú thích đây là hiển thị theo thời hạn server), lựa chọn **thanh toán mô phỏng (`Thành công` / `Thất bại`)**, nút **`Hủy giữ ghế`**, và cảnh báo rõ **vé đã thanh toán thành công không thể hủy**.

### 4.4. Phạm vi tạm loại bỏ so với UI tham khảo ban đầu
Các thành phần từng xuất hiện trong bản mockup tham khảo nhưng **chưa có trong SRS v1.0 / Decision Log** được tạm thời loại bỏ, không đưa vào code hay backlog Phase 1–MVP:
- **Tên thương hiệu & đa rạp:** Đổi từ `CineHub` / `PVR Elante Mall` sang **`CineFlow`** (1 rạp duy nhất, chỉ hiển thị tên phòng chiếu; ô tìm kiếm chỉ tìm phim).
- **Nhóm bán thêm & khuyến mãi:** Bỏ tab `Offers`, tab `Food & Beverages`, bước `4. Food & Beverages` trong stepper, `Convenience Fee`, `Apply Coupon`, banner combo bắp nước.
- **Thành phần chưa có dữ liệu/chức năng:** Bỏ icon chuông thông báo, nút `Watch Trailer`, chế độ `View: Classic | Spacious`, nhãn `Dolby Atmos / 4K / Immersive Sound`, loại ghế `Wheelchair` *(thay bằng `COUPLE`)*.
- **Tiền tệ & bản quyền ảnh:** Đổi toàn bộ đơn vị tiền tệ sang **VND số nguyên**; ảnh poster phim trên repo public sử dụng placeholder hoặc ảnh không vướng bản quyền.

---

## 5. Quy chuẩn Loading, Empty, Error & Responsive

| Trạng thái | Quy chuẩn hiển thị bắt buộc |
|---|---|
| **Loading** | Dùng Skeleton (cho danh sách phim, bảng Admin, sơ đồ ghế) hoặc spinner + chữ rõ nghĩa ("Đang tải sơ đồ ghế..."). Không để màn hình trắng trơn khi chờ API. |
| **Empty** | Hiển thị icon nhẹ + thông điệp cụ thể theo ngữ cảnh (vd: *"Không có suất chiếu nào cho ngày đã chọn"*, *"Bạn chưa có đơn đặt vé nào"*) + nút gợi ý quay lại/xóa bộ lọc. |
| **Error (API & Mạng)** | Parse format lỗi thống nhất `{ "error": { "code", "message" } }`:<br>- `401`: Điều hướng về `/login` (kèm thông báo hết phiên đăng nhập).<br>- `403`: Thông báo không có quyền truy cập.<br>- `409 SEAT_CONFLICT`: Hiển thị thông báo ghế vừa có người giữ/đặt và nút **`Tải lại sơ đồ ghế`**.<br>- `409` hết hạn hold ở checkout: Thông báo giữ ghế đã hết hạn, nút **`Chọn ghế lại`**.<br>- `5xx` / mất kết nối BE: Thông báo lỗi thân thiện + nút **`Thử lại`** (không hiển thị stack trace hay thông tin DB). |
| **Responsive** | Kiểm tra tối thiểu 2 mốc: **Mobile (`375px`)** và **Desktop (`1280px+`)**.<br>- Customer header thu gọn menu thành nút menu trên mobile.<br>- Admin sidebar thu gọn thành drawer trên `< 1024px`. |

---

## 6. Quy chuẩn tên Route & API Error Handling cho Frontend/Backend đồng bộ (`F06` / `F11`)

- Frontend luôn đọc base URL Backend từ biến môi trường `VITE_API_BASE_URL` (không hardcode URL hay đưa secret vào `VITE_*`).
- Mọi request tới API có dùng `HttpOnly` refresh cookie phải cấu hình `credentials: "include"` trên `fetch` / API client (`D03`).
- Các trang Admin (`/admin/bookings`, `/admin/revenue`, `/admin`) do B phụ trách API dùng chung hoàn toàn `AdminLayout`, `Table`, `Badge` và bộ biến CSS trong scope `.theme-admin` của tài liệu này.
