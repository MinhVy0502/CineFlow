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

### 1.1. Customer Theme — **Dark Cinematic**

| Token / Vai trò | Giá trị đề xuất (Hex) | Mục đích sử dụng |
|---|---|---|
| `--background` | `#09090B` | Nền chính toàn trang (đen sâu điện ảnh) |
| `--card` / `--surface` | `#12141C` | Nền card phim, modal, panel checkout |
| `--surface-elevated` | `#1B1F2A` | Nền hover, header, thanh tóm tắt ghế |
| `--foreground` | `#F8FAFC` | Chữ tiêu đề và nội dung chính (tương phản cao) |
| `--muted-foreground` | `#94A3B8` | Chữ phụ (thời lượng, phụ đề, giờ chiếu) |
| `--primary` | `#E11D48` *(Cinema Crimson)* | CTA chính ("Đặt vé", "Giữ ghế", "Thanh toán") |
| `--primary-foreground` | `#FFFFFF` | Chữ trên nút `--primary` |
| `--accent` / Gold | `#F59E0B` *(Cinema Amber)* | Điểm nhấn suất nổi bật, badge `VIP`, đếm ngược |
| `--border` | `#272C3A` | Viền mảnh card, input, bảng |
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

### 2.2. Spacing & Layout Grid
- **Customer Portal:** Container max-width `1200px` (`max-w-6xl mx-auto px-4 md:px-6`), khoảng cách giữa các section `24px–32px`.
- **Admin Portal:** Sidebar cố định rộng `240px–256px` trên desktop (thu gọn thành drawer/sheet trên mobile/tablet), topbar cao `56px–64px`, padding vùng nội dung `16px–24px`.
- **Radius chuẩn:** `rounded-lg` (`8px`) cho card/modal, `rounded-md` (`6px`) cho button/input/ghế.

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
| **STANDARD** | `1` | Ô đơn chuẩn (`1 cột`), viền mảnh | `base_price + surcharge_STANDARD` |
| **VIP** | `1` | Ô đơn (`1 cột`), viền nhấn vàng hổ phách (`#F59E0B`) + gắn ký hiệu nhỏ/viền kép | `base_price + surcharge_VIP` |
| **COUPLE** | `2` | **Ô rộng gấp đôi (`2 cột` liền nhau)**, biểu tượng đôi / nhãn `(2 chỗ)` | `2 × base_price + surcharge_COUPLE` |

- Ghế `COUPLE` luôn được chọn và bỏ chọn **nguyên cặp** (1 lần click chọn `1` ghế đôi tính là **`+2` chỗ** vào giới hạn `8` chỗ ngồi tối đa).

### 4.2. Năm trạng thái hiển thị của ô ghế

| Trạng thái | Màu & Viền (Dark Cinematic) | Ký hiệu / Icon kèm theo | Tương tác & `aria-label` mẫu |
|---|---|---|---|
| **AVAILABLE** *(Trống)* | Nền tối `#1B1F2A`, viền sáng `#475569` *(hoặc viền `#F59E0B` với VIP)* | Mã ghế (`A1`, `C4`, `J1-J2`) | Click được; `aria-label="Ghế A1, Thường, Trống, 70.000 đồng"` |
| **SELECTED** *(Đang chọn)* | Nền nổi `#E11D48`, chữ trắng, viền sáng `#FB7185` | Mã ghế + icon dấu tích `✓` | Click để bỏ chọn; `aria-label="Ghế A1, Đang chọn"` |
| **HELD** *(Đang được giữ)* | Nền hổ phách nhạt/viền nét đứt `#D97706`, độ mờ trung bình | Icon đồng hồ `⏳` + chữ mờ | Disabled (không click được); không lộ tên/ID người giữ |
| **BOOKED** *(Đã đặt)* | Nền xám đậm `#1E293B`, opacity thấp, viền tối | Icon khóa/gạch chéo `✕` | Disabled (không click được) |
| **DISABLED** *(Ngừng dùng)* | Nền rất mờ + gạch chéo | Icon `—` / Ẩn hoặc khóa | Disabled |

### 4.3. Bố cục màn hình Chọn ghế (`/showtimes/:id/seats`) & Checkout (`/checkout/:bookingId`)
- Phía trên sơ đồ: Dải cong **`MÀN HÌNH / SCREEN`** làm mốc định hướng.
- Trên mobile: Vùng sơ đồ ghế đặt trong khung cuộn ngang mượt (`overflow-x-auto`) để giữ thẳng hàng các cột ghế, không bị rớt dòng làm sai sơ đồ phòng.
- Có nút **`Làm mới trạng thái ghế`** (gọi lại `GET /api/v1/showtimes/:id/seats`) vì hệ thống dùng REST API, không bắt buộc WebSocket.
- Khung tóm tắt bên phải (hoặc thanh cố định phía dưới trên mobile): hiển thị tên phim, phòng, giờ chiếu, danh sách ghế đã chọn, bộ đếm chỗ ngồi **`x / 8 chỗ`**, tổng tiền tạm tính VND và nút CTA **`Giữ ghế & Thanh toán`**.
- Màn hình `/checkout/:bookingId`: hiển thị rõ **đồng hồ đếm ngược 5 phút** (`MM:SS`, chú thích đây là hiển thị theo thời hạn server), **2 nút hoặc lựa chọn tình huống thanh toán mô phỏng (`Thành công` / `Thất bại`)**, nút **`Hủy giữ ghế`**, và cảnh báo rõ **vé đã thanh toán thành công không thể hủy**.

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
