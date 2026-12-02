# CineFlow F05 · Data Dictionary

**Bản để Member A review** · Đọc [ERD và đối chiếu DB01–DB26](erd.md) trước khi duyệt các khóa. Mỗi mục dưới đây ghi tên vật lý, kiểu PostgreSQL, khả năng NULL và ý nghĩa. Bảng/cột kỹ thuật, mặc định và index chi tiết là đề xuất F05 trừ các quyết định đã xác nhận trong ERD.

UUID PK độc lập được hệ thống sinh khi insert. Với FK, writer lấy khóa của hàng đích. Mọi cột bắt buộc phải được cấp lúc tạo trừ giá trị mặc định đã ghi. TIMESTAMPTZ(3) lưu thời điểm tuyệt đối, kết nối DB sử dụng UTC. Tên model ghi cạnh tên bảng, thuộc tính Prisma đổi snake_case sang camelCase. Số tiền dùng INTEGER VND; tính trung gian và tổng báo cáo bằng kiểu đủ rộng trước khi kiểm tra phạm vi cột lưu.

| Enum | Giá trị |
|---|---|
| UserRole / UserStatus | CUSTOMER, ADMIN / ACTIVE, LOCKED |
| Provider | GOOGLE |
| MovieStatus | DRAFT, PUBLISHED, INACTIVE |
| CatalogStatus | ACTIVE, INACTIVE |
| SeatType | STANDARD, VIP, COUPLE |
| ShowtimeStatus | SCHEDULED, CANCELLED, INACTIVE |
| InventoryStatus | AVAILABLE, HELD, BOOKED |
| BookingStatus | PENDING, CONFIRMED, CANCELLED, EXPIRED |
| PaymentStatus | SUCCESS, FAILED |

## users · User

A · Tài khoản và profile.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| id | UUID | — | PK |
| full_name | TEXT | — | Họ tên hiển thị không rỗng |
| email | TEXT | — | Địa chỉ đã trim và chuẩn hóa chữ thường trước khi ghi, UNIQUE |
| password_hash | TEXT | Có | Argon2id cho đăng nhập mật khẩu, NULL với tài khoản chỉ dùng Google |
| phone | TEXT | Có | Số điện thoại dạng chuỗi |
| avatar_url | TEXT | Có | URL ảnh |
| role | UserRole | — | CUSTOMER khi tự đăng ký, ADMIN qua seed |
| status | UserStatus | — | Mặc định ACTIVE |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |
| updated_at | TIMESTAMPTZ(3) | — | Khởi tạo bằng created_at, writer cập nhật mỗi lần sửa |

## oauth_accounts · OAuthAccount

A · Danh tính bên ngoài đã liên kết.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| provider | Provider | — | PK phần 1 |
| subject | TEXT | — | PK phần 2, Google sub ổn định |
| user_id | UUID | — | FK users.id, liên kết sau xác minh |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |

## refresh_sessions · RefreshSession

A · Mỗi hàng là một đời token trong phiên thiết bị.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| id | UUID | — | PK |
| user_id | UUID | — | FK users.id |
| token_hash | TEXT | — | UNIQUE, chỉ lưu digest |
| family_id | UUID | — | Cùng phiên thiết bị giữ một family qua rotation |
| parent_id | UUID | Có | Đời trước, NULL ở gốc, UNIQUE khi có |
| expires_at | TIMESTAMPTZ(3) | — | Hạn token 7 ngày kể từ lúc cấp |
| revoked_at | TIMESTAMPTZ(3) | Có | Thời điểm thu hồi hoặc tiêu thụ |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |
| updated_at | TIMESTAMPTZ(3) | — | Khởi tạo bằng created_at, writer cập nhật mỗi lần sửa |

## movies · Movie

A · Danh mục phim.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| id | UUID | — | PK |
| title | TEXT | — | Tên phim |
| description | TEXT | — | Mô tả |
| duration_minutes | INTEGER | — | Thời lượng nguyên dương |
| poster_url | TEXT | Có | URL poster |
| trailer_url | TEXT | Có | URL trailer |
| release_date | DATE | — | Ngày phát hành theo lịch địa phương |
| age_rating | TEXT | Có | Nhãn phân loại tuổi, A duyệt tập giá trị |
| status | MovieStatus | — | Mặc định DRAFT |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |
| updated_at | TIMESTAMPTZ(3) | — | Khởi tạo bằng created_at, writer cập nhật mỗi lần sửa |

## genres · Genre

A · Danh mục thể loại.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| id | UUID | — | PK |
| name | TEXT | — | Tên thể loại chuẩn hóa, UNIQUE |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |
| updated_at | TIMESTAMPTZ(3) | — | Khởi tạo bằng created_at, writer cập nhật mỗi lần sửa |

## movie_genres · MovieGenre

A · Gán thể loại cho phim.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| movie_id | UUID | — | PK phần 1, FK movies.id |
| genre_id | UUID | — | PK phần 2, FK genres.id |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |

## halls · Hall

A · Phòng và biên sơ đồ.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| id | UUID | — | PK |
| name | TEXT | — | Tên phòng không rỗng, UNIQUE |
| row_count | INTEGER | — | Số hàng > 0 |
| column_count | INTEGER | — | Số cột > 0 |
| status | CatalogStatus | — | ACTIVE hoặc INACTIVE |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |
| updated_at | TIMESTAMPTZ(3) | — | Khởi tạo bằng created_at, writer cập nhật mỗi lần sửa |

## seats · Seat

A · Một hàng dữ liệu cho cả ghế đôi.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| id | UUID | — | PK |
| hall_id | UUID | — | FK halls.id |
| row_label | TEXT | — | Nhãn hàng chuẩn hóa A…Z đến AA…, suy ra chỉ số từ 1 |
| seat_number | INTEGER | — | Cột bắt đầu từ 1 |
| seat_type | SeatType | — | Loại ghế, FK seat_type_surcharges.seat_type |
| capacity | INTEGER | — | Số vị trí liền nhau |
| status | CatalogStatus | — | ACTIVE có thể đưa vào suất mới |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |
| updated_at | TIMESTAMPTZ(3) | — | Khởi tạo bằng created_at, writer cập nhật mỗi lần sửa |

## seat_type_surcharges · SeatTypeSurcharge

A+B · Cấu hình seed theo loại.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| seat_type | SeatType | — | PK tự nhiên, đúng một dòng mỗi loại |
| surcharge | INTEGER | — | VND nguyên cho một ghế vật lý hoặc một cặp |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |
| updated_at | TIMESTAMPTZ(3) | — | Khởi tạo bằng created_at, writer cập nhật mỗi lần sửa |

## showtimes · Showtime

A · Lịch chiếu và giá cơ sở.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| id | UUID | — | PK |
| hall_id | UUID | — | FK halls.id |
| movie_id | UUID | — | FK movies.id |
| start_at | TIMESTAMPTZ(3) | — | Giờ bắt đầu |
| end_at | TIMESTAMPTZ(3) | — | Giờ kết thúc |
| duration_minutes_snapshot | INTEGER | — | Thời lượng phim tại lúc lập lịch |
| base_price | INTEGER | — | Giá VND mỗi chỗ |
| status | ShowtimeStatus | — | Mặc định SCHEDULED |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |
| updated_at | TIMESTAMPTZ(3) | — | Khởi tạo bằng created_at, writer cập nhật mỗi lần sửa |

## bookings · Booking

B · Đơn giữ ghế và vé lịch sử.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| id | UUID | — | PK |
| user_id | UUID | — | FK users.id, chủ booking |
| showtime_id | UUID | — | FK showtimes.id |
| status | BookingStatus | — | PENDING lúc giữ thành công |
| hold_expires_at | TIMESTAMPTZ(3) | — | Deadline ban đầu, giữ lại cho lịch sử |
| movie_title_snapshot | TEXT | — | Tên phim tại hold |
| hall_name_snapshot | TEXT | — | Tên phòng tại hold |
| start_at_snapshot | TIMESTAMPTZ(3) | — | Giờ chiếu trên vé |
| end_at_snapshot | TIMESTAMPTZ(3) | — | Giờ kết thúc tại hold |
| total_amount | INTEGER | — | Tổng VND đã chốt |
| booking_code | TEXT | Có | Chỉ sinh khi xác nhận, UNIQUE |
| confirmed_at | TIMESTAMPTZ(3) | Có | Thời điểm xác nhận thành công |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |
| updated_at | TIMESTAMPTZ(3) | — | Khởi tạo bằng created_at, writer cập nhật mỗi lần sửa |

## showtime_seats · ShowtimeSeat

A khởi tạo, B chuyển trạng thái · Tồn ghế theo suất.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| showtime_id | UUID | — | PK phần 1 |
| seat_id | UUID | — | PK phần 2 |
| hall_id | UUID | — | Khóa đối chiếu phòng của cả suất và ghế |
| status | InventoryStatus | — | Trạng thái bán của ghế trong suất |
| booking_id | UUID | Có | Đơn đang giữ hoặc đã mua |
| hold_expires_at | TIMESTAMPTZ(3) | Có | Chỉ có khi HELD |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |
| updated_at | TIMESTAMPTZ(3) | — | Khởi tạo bằng created_at, writer cập nhật mỗi lần sửa |

## booking_items · BookingItem

B · Một dòng cho một ghế đơn hoặc một cặp tại thời điểm giữ.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| booking_id | UUID | — | PK phần 1 |
| seat_id | UUID | — | PK phần 2 |
| showtime_id | UUID | — | Đối chiếu suất của booking và inventory |
| seat_type_snapshot | SeatType | — | Loại tại hold |
| seat_code_snapshot | TEXT | — | Mã hiển thị, gồm đủ hai vị trí với COUPLE |
| capacity_snapshot | INTEGER | — | Số chỗ của dòng |
| base_price_snapshot | INTEGER | — | Giá cơ sở mỗi chỗ |
| surcharge_snapshot | INTEGER | — | Phụ phí tính một lần cho dòng |
| unit_price_snapshot | INTEGER | — | Thành tiền của cả dòng, kể cả ghế đôi |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |

## payments · Payment

B · Một attempt mock đã có kết quả.

| Cột | Kiểu | NULL | Nội dung / mặc định |
|---|---|:---:|---|
| id | UUID | — | PK |
| booking_id | UUID | — | FK bookings.id |
| status | PaymentStatus | — | Kết quả terminal |
| amount | INTEGER | — | Tổng VND đã snapshot của booking |
| idempotency_key | TEXT | — | Khóa retry từ client, không rỗng |
| request_hash | TEXT | — | Digest của payload nghiệp vụ chuẩn hóa |
| response_snapshot | JSONB | — | Kết quả HTTP và body của attempt tại thời điểm quyết định |
| paid_at | TIMESTAMPTZ(3) | Có | Thời điểm thanh toán chỉ với SUCCESS |
| created_at | TIMESTAMPTZ(3) | — | DB gán khi tạo |

## Khóa, lịch sử và phạm vi kiểm tra

Mặc định FK dùng ON DELETE RESTRICT, định danh và khóa tham chiếu bất biến. Hai FK của movie_genres có thể CASCADE khi xóa danh mục chưa có lịch sử. Dùng trạng thái để ngừng bán/phát hành và LOCKED cho user. Booking, item, inventory của suất đã dùng và payment giữ nguyên để truy vết, kể cả khi hủy hold.

| Quan hệ | Khóa đích / ràng buộc | Lỗi bị chặn |
|---|---|---|
| Inventory → lịch và sơ đồ phòng | showtime_seats.(showtime_id,hall_id) → showtimes.(id,hall_id); (seat_id,hall_id) → seats.(id,hall_id). Mỗi cặp đích có UNIQUE. | Gán ghế phòng khác vào suất |
| Đơn hiện hành của ghế | showtime_seats.(booking_id,showtime_id) → bookings.(id,showtime_id), UNIQUE cặp đích. FK cho phép booking_id NULL khi AVAILABLE. | Giữ ghế bằng đơn của suất khác |
| Item → booking và tồn | booking_items.(booking_id,showtime_id) → bookings.(id,showtime_id); (showtime_id,seat_id) → showtime_seats PK. PK (booking_id,seat_id). | Dòng trùng ghế trong đơn, ghế không thuộc suất; vẫn giữ được các lần giữ khác nhau |
| Rotation | (parent_id,user_id,family_id) → refresh_sessions.(id,user_id,family_id), UNIQUE bộ ba đích; UNIQUE(parent_id), parent_id khác id. Một gốc cho mỗi family_id bằng unique có điều kiện parent_id NULL. | Nối nhầm user/family hoặc sinh hai successor. Tạo con từ cha có sẵn, liên kết bất biến. |
| Danh tính | UNIQUE(email) trên email lưu đã trim/lower và CHECK dạng chuẩn; PK(provider,subject). Đề xuất UNIQUE(user_id,provider). | Trùng email hoặc một danh tính Google thuộc nhiều user |
| Hai ràng buộc DB26 | UNIQUE(user_id,showtime_id) WHERE status=PENDING trên bookings; UNIQUE(booking_id) WHERE status=SUCCESS trên payments. | Hai hold đang hoạt động hoặc hai lần trả tiền thành công. Deadline đã qua vẫn chiếm khóa PENDING cho tới khi ghi EXPIRED. |
| Idempotency / mã vé | UNIQUE(booking_id,idempotency_key); UNIQUE(booking_code), cho phép nhiều NULL. | Trùng attempt hoặc mã công khai |

**CHECK trong cùng dòng.** Số tiền ≥ 0. Ghế thường/VIP có capacity 1, COUPLE có capacity 2; cùng điều kiện với snapshot item. unit_price_snapshot = capacity_snapshot × base_price_snapshot + surcharge_snapshot. Dùng số học đủ rộng khi kiểm tra. end_at = start_at + thời lượng snapshot dương tính theo phút. expires_at của phiên > created_at. Booking có created_at < hold_expires_at ≤ start_at_snapshot. CONFIRMED có cả confirmed_at và booking_code đúng mẫu `^CF-[A-Z0-9]{10}$`, ba trạng thái khác để cả hai NULL. Payment SUCCESS có paid_at, FAILED để NULL. AVAILABLE không có booking_id/deadline; HELD bắt buộc cả hai; BOOKED có booking_id và xóa deadline. Lưu thời điểm giao dịch nhất quán ở độ chính xác mili giây.

**Hình học phòng.** Kiểm tra số hàng/cột dương, seat_number ≥ 1, UNIQUE(hall_id,row_label,seat_number). Với cùng phòng/hàng, khoảng cột nửa mở [seat_number, seat_number + capacity) phải rời nhau. Ví dụ COUPLE bắt đầu ở 4 chiếm 4–5, nên ghế bắt đầu ở 5 xung đột. UNIQUE vị trí đầu chưa đủ. Đề xuất exclusion constraint theo phòng, hàng và khoảng số nguyên (custom SQL, kiểm tra hỗ trợ btree_gist ở F10). Kiểm tra hàng và cột cuối ≤ kích thước phòng trong transaction giữ khóa hall; mọi writer sửa ghế/kích thước phòng dùng cùng khóa. Khóa cấu trúc có suất hiện tại/tương lai sử dụng. Để thay bố cục có lịch sử, giữ phòng/ghế cũ và dùng định danh phòng mới khi cần. Ngừng bán không được làm sai vé đã phát hành.

## Các transaction bắt buộc

1. **Identity.** Khi tạo Google-only user, tạo liên kết và user cùng transaction. Chỉ cho password_hash NULL nếu có phương thức OAuth hợp lệ; khi gỡ liên kết phải còn phương thức đăng nhập. Xác minh subject và email_verified; email trùng cần người dùng đăng nhập để liên kết. Token access 15 phút, refresh 7 ngày. Rotation khóa user rồi phiên, kiểm tra expiry/revocation, thu hồi đời cũ và tạo đúng một đời kế tiếp. Khóa tài khoản cùng transaction thu hồi toàn bộ phiên. Đề xuất mọi writer tạo/rotate phiên, hold và payment khóa user trước và kiểm tra ACTIVE; chốt xử lý reuse hoặc retry đa tab với A.
2. **Suất chiếu.** Khi tạo/sửa/chuyển phòng, khóa các hall liên quan theo ID tăng dần, sau đó khóa suất nếu có. Bỏ chính suất đang sửa, tìm xung đột với mọi suất chiếm phòng khi start_mới < end_cũ + 15 phút và end_mới + 15 phút > start_cũ. Vừa đủ 15 phút thì hợp lệ. Đề xuất INACTIVE chỉ dừng bán, vẫn chiếm phòng; CANCELLED nhả lịch. A xác nhận trước F06. Chỉ cho bán SCHEDULED trước start_at. Bảo toàn lịch khi đã có booking: chặn đổi giá/phòng và thao tác phá lịch sử; đề xuất từ chối hủy suất đang có hold/vé đến khi hai bên chốt cách xử lý. Tạo suất và inventory cùng transaction.
3. **Hold.** Theo thứ tự khóa đã duyệt, khóa showtime → các booking liên quan theo ID → toàn bộ ghế liên quan theo seat_id. Nếu cần khóa user/hall thì lấy trước showtime. Dùng thời gian DB thực sau khi chờ khóa (tránh giá trị cố định đầu transaction). Dọn hold hết hạn liên quan, kể cả của cùng user dù chọn ghế khác. Kiểm tra chủ thể CUSTOMER/ACTIVE, suất còn bán, ghế AVAILABLE phân biệt và tổng capacity từ 1 đến 8. Chốt giá, snapshot và deadline min(thời điểm quyết định + 5 phút, start_at). Tạo PENDING, item, tổng tiền và HELD cùng transaction. Một ghế xung đột trả 409 cho cả yêu cầu. Hold đang hiệu lực của cùng user/suất thì cho tiếp tục hoặc hủy trước khi tạo mới.
4. **Hết hạn/hủy.** Ghi EXPIRED khi đạt deadline; hủy chủ động còn hạn ghi CANCELLED. Giải phóng toàn bộ inventory HELD đúng booking trong cùng transaction, kiểm tra số hàng khớp item. Commit việc hết hạn trước khi trả 409 nếu request tiếp theo bị từ chối. Đóng trình duyệt hoặc khóa tài khoản không giải phóng hold ngay. CONFIRMED là terminal. Khi đọc sơ đồ, lịch sử hoặc xử lý hold/payment, áp dụng lazy expiration theo F04.
5. **Thanh toán.** Sau xác thực user và owner, tuần tự hóa theo cùng khóa. Tra (booking_id,key) trước khi từ chối do booking terminal: cùng hash trả snapshot đã lưu kể cả FAILED cũ, hash khác trả 409. Với key mới kiểm tra PENDING, deadline, seat ownership, quyền và tổng tiền từ snapshot. FAILED ghi một attempt, giữ nguyên hold còn hạn, lần thử mới cần key mới. SUCCESS ghi attempt cùng CONFIRMED, mã vé và toàn bộ ghế BOOKED trong một transaction; sinh mã ngẫu nhiên và thử lại khi va UNIQUE qua savepoint hoặc retry toàn transaction an toàn. response_snapshot chứa HTTP status và payload trả cho owner, tránh token/PII không cần thiết. Chốt phạm vi lưu request bị từ chối trước attempt tại F06.
6. **Bất biến nhiều hàng.** Khi commit, với PENDING hợp lệ, tập ghế HELD và deadline phải khớp trọn bộ item và deadline đơn; với CONFIRMED, toàn bộ ghế BOOKED cùng đúng một payment SUCCESS. Tổng item bằng bookings.total_amount và payments.amount, ticket count là tổng capacity_snapshot. CHECK một hàng không thể chứng minh các điều kiện này. Chủ sở hữu module kiểm tra trong transaction trước commit; mọi writer đi cùng đường ghi. Với ghi trực tiếp ngoài service, cần A/B duyệt deferred constraint trigger hoặc hạn chế quyền ghi.

## Index và cách đọc dữ liệu

Ngoài index từ PK/UNIQUE, đề xuất index theo đường truy vấn sau. F10 đo với dữ liệu đại diện trước khi thêm index trùng tiền tố.

| Bảng | Index đề xuất | Truy vấn |
|---|---|---|
| refresh_sessions | (user_id, revoked_at), (family_id, revoked_at) | Thu hồi theo user hoặc thiết bị |
| movie_genres, movies | (genre_id,movie_id); movies.(status,release_date) | Lọc thể loại, danh mục đã công bố |
| showtimes | (hall_id,start_at), (movie_id,status,start_at) | Kiểm tra lịch phòng, liệt kê suất cho phim |
| bookings | (user_id,created_at,id); (showtime_id,hold_expires_at) WHERE PENDING | Phân trang lịch sử, phát hiện hold hết hạn |
| showtime_seats | (booking_id) WHERE booking_id có giá trị | Giải phóng hoặc xác nhận trọn bộ ghế |
| booking_items | (showtime_id,seat_id) | Truy vết lịch sử ghế theo suất |
| payments | (paid_at,booking_id) WHERE SUCCESS; (booking_id,created_at) | Báo cáo và lịch sử attempt |

**Báo cáo.** Chọn các payment SUCCESS theo paid_at; đề xuất khoảng [from,to) từ biên ngày/tháng Asia/Ho_Chi_Minh đổi sang UTC. Mỗi payment đủ điều kiện đóng góp amount đúng một lần và một booking xác nhận. Gộp item theo booking trước khi nối để tính tổng capacity_snapshot. Ví dụ một đơn gồm một VIP và một COUPLE có ba vé, một booking, một khoản thu. FAILED và lần replay không cộng doanh thu. Hiển thị vé theo snapshot booking/item kể cả khi phim, phòng hay phụ phí đã đổi.

**Bàn giao F06/F10.** Kiểm tra khả năng biểu diễn của phiên bản Prisma 7 được khóa cho dự án. Ghi nhận riêng CHECK, exclusion/extension và partial unique/index có predicate; dùng custom SQL ở F10 cho phần công cụ chưa biểu diễn đầy đủ. Các kiểm tra liên bảng, khóa hàng và atomic replay phải có trong thiết kế service. Chỉ chuyển sang migration sau review F06. Ca nghiệm thu: hai hold tranh một ghế; hai hold cùng user/suất; đúng deadline sau khi chờ khóa; COUPLE vượt biên/chồng ghế; lịch cách đúng 15 phút; retry FAILED và replay sau SUCCESS; khóa user đồng thời payment; tổng doanh thu với nhiều item và nhiều attempt.
