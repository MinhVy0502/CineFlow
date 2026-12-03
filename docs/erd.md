# CineFlow F05 · Sơ đồ quan hệ dữ liệu

**Chủ trì:** Member B · **Reviewer:** Member A · **Trạng thái:** B đã xác nhận DB01–DB26, thiết kế F05 chờ A review. Đọc cùng [Data Dictionary](data-dictionary.md).

Một ghế vật lý có một định danh trong phòng. Mỗi suất tạo một dòng tồn cho ghế đó. Mỗi lần giữ thành công tạo một booking và bộ item bất biến. Sau khi hold hết hạn, booking khác có thể dùng lại cùng ghế trong suất, trong khi vé cũ vẫn đọc được từ snapshot.

```mermaid
erDiagram
    users ||--o{ oauth_accounts : lien_ket
    users ||--o{ refresh_sessions : so_huu
    refresh_sessions o|--o| refresh_sessions : ke_nhiem
    movies ||--o{ movie_genres : thuoc
    genres ||--o{ movie_genres : phan_loai
    halls ||--o{ seats : chua
    seat_type_surcharges ||--o{ seats : ap_dung
    movies ||--o{ showtimes : duoc_chieu
    halls ||--o{ showtimes : to_chuc
    showtimes ||--o{ showtime_seats : khoi_tao
    seats ||--o{ showtime_seats : hien_dien
    users ||--o{ bookings : dat
    showtimes ||--o{ bookings : nhan
    bookings o|--o{ showtime_seats : giu_hoac_mua
    bookings ||--|{ booking_items : gom
    showtime_seats ||--o{ booking_items : lich_su
    bookings ||--o{ payments : thu_thanh_toan
```

**Cách đọc:** phía booking của liên kết tồn ghế là tùy chọn. Một dòng tồn chỉ trỏ đến tối đa một đơn hiện hành nhưng có thể xuất hiện trong nhiều item lịch sử. Một booking đã commit phải có ít nhất một item. Khóa ghép và quy tắc chuyển trạng thái nằm trong [Data Dictionary](data-dictionary.md). Dashboard, doanh thu và vé được đọc từ các bảng nghiệp vụ.

## Đối chiếu các quyết định của B

| Quyết định B xác nhận | Áp dụng trong F05 | Đối chiếu và nội dung A cần review |
|---|---|---|
| DB01–DB04 · Khóa, tên, thời gian, enum | UUID thực thể chính, khóa ghép cho quan hệ, snake_case ở DB, PascalCase/camelCase ở Prisma. Thời điểm nghiệp vụ dùng TIMESTAMPTZ(3). | D02 dùng khóa tự nhiên seat_type cho cấu hình. release_date là ngày lịch. A review tên enum và mapping tại F06. |
| DB05–DB07 · Profile, nhiều phiên, khóa tài khoản | Email và họ tên bắt buộc. Password hash bắt buộc với tài khoản mật khẩu. Mỗi thiết bị có family độc lập. Khóa tài khoản chặn tạo hold và thanh toán, giữ hold đến expiry. | D03/D06 và F04 tương thích. A đã duyệt chính sách hold của user bị khóa tại PR #19. A review hash nullable cho Google-only, chuỗi rotation và khóa user khi ghi. |
| DB08–DB10 · Phim và thể loại | movies ↔ movie_genres ↔ genres. Phim có metadata, ngày phát hành, phân loại tuổi và ba trạng thái quản trị. | D04 bảo toàn lịch sử. Đang/sắp chiếu là dữ liệu suy ra từ ngày phát hành và suất, tách khỏi trạng thái công bố. A review điều kiện PUBLISHED và quy tắc hiển thị ở biên ngày. |
| DB11–DB14 · Phòng, ghế, phụ phí | Ghế đôi chiếm hai cột từ seat_number trong một hàng. Phòng có giới hạn hàng/cột. Giữ nguyên cấu trúc đang được suất hiện tại/tương lai dùng. Seed STANDARD 0, VIP 30.000, COUPLE 40.000 VND/cặp. | D01/D02 chốt công thức. Giá trong ví dụ F04 là minh họa. Với base 80.000, giá theo seed mới là 80.000 / 110.000 / 200.000 VND. A review cách xử lý ghế ngừng dùng và kiểm tra chồng vị trí. |
| DB15–DB17 · Lịch chiếu | Lưu start_at, end_at và duration_minutes_snapshot. SCHEDULED/CANCELLED/INACTIVE là trạng thái quản trị. Khóa phòng, kiểm tra cả hai phía và nghỉ đủ 15 phút. | D04, F04 thống nhất. F01/F03 dùng starts_at, F04 dùng startsAt. DB15 chọn **start_at** làm một cột vật lý. A/B thống nhất tên DTO tại F06. A review suất INACTIVE còn chiếm phòng. |
| DB18–DB21 · Tồn ghế và lịch sử | PK tồn (showtime_id, seat_id). Item giữ nguyên mã ghế, loại, capacity và ba mức giá. Booking chụp phim/phòng/giờ tại hold, sinh mã CF-XXXXXXXXXX khi thanh toán thành công. | D01/D02/D05/D07 và F04 tương thích. A review khóa ghép bổ trợ và định dạng snapshot. |
| DB22–DB23 · Mock payment | Chỉ SUCCESS/FAILED. Mỗi attempt lưu khóa, fingerprint và kết quả để replay. | Cụ thể hóa F04-D04. A review thành phần fingerprint, nội dung response và thời hạn lưu ở F06. |
| DB24–DB26 · Toàn vẹn | RESTRICT lịch sử, cascade chọn lọc cho liên kết. Composite FK kiểm tra cùng phòng/suất. Hai partial unique index bảo vệ một PENDING/user/suất và một SUCCESS/booking. | D04/D05 và thứ tự khóa F04 tiếp tục áp dụng. A review các CHECK, index và trách nhiệm từng writer trong từ điển. |

## Ranh giới ghi và nghiệm thu

A quản lý identity, phim, phòng, ghế và suất. Khi A tạo suất, cùng transaction khởi tạo inventory AVAILABLE cho ghế được bán. Đề xuất biểu diễn ghế vô hiệu trên sơ đồ bằng trạng thái vật lý của seats, không tạo inventory bán cho ghế này. B quản lý mọi thay đổi HELD/BOOKED và giải phóng ghế sau khởi tạo. A và B dùng cùng quy tắc khóa khi thao tác ảnh hưởng đến inventory.

F01 là baseline đã thống nhất. PR F04 được A duyệt, trong đó A xác nhận rõ khóa halls → showtimes, showtimes → bookings → showtime_seats, deadline hold, giới hạn một hold và chính sách khóa tài khoản. B xác nhận toàn bộ DB01–DB26 ở F05. Các lựa chọn chi tiết bổ sung trong từ điển là đề xuất để A duyệt. Chưa thấy mâu thuẫn nghiệp vụ bắt buộc thay đổi F01/F04. Trước F10, F06 cần thống nhất tên trường, chính sách trạng thái suất và hợp đồng replay.

Nguồn: [F01 Decision Log](https://github.com/MinhVy0502/CineFlow/blob/f895a48/docs/decisions.md) · [F04 và review của Member A](https://github.com/MinhVy0502/CineFlow/pull/19) · [Tiêu chí F05](https://github.com/MinhVy0502/CineFlow/issues/5).
