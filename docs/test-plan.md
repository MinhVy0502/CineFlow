# F15 — Test plan P0 Auth, Booking và Payment

Owner: Member B; Auth/Users/Showtime: Member A; reviewer chéo: A+B.
Ngày: 2026-12-03. Căn cứ: F05/F06, F09, F11; [Auth/Transaction review](auth-transaction-review.md).

## Mức kiểm thử và tình trạng

**Đã tự động hóa:** 6 test nền tảng F09; 7 test chặn cấu hình DB sai; 4 integration tests dùng PostgreSQL thật (HTTP app, commit, rollback, unique refresh successor đồng thời). Không mock Prisma/pg trong integration suite. HTTP `/ping` không truy vấn DB: DB assertions riêng kiểm tra kết nối, dữ liệu commit và rollback thực sự.

**Planned:** mọi ca Auth/Booking/Payment trong bảng dưới; chưa có endpoint/service nên chưa ghi test skip/todo giả như đã đạt. Các policy A15-* chưa xác nhận có expected result đề xuất, chưa là acceptance cuối.

Unit tests dùng clock có thể điều khiển cho JWT; DB integration dùng PostgreSQL 18, migration thật, không SQLite/in-memory. API test dùng Supertest với app thật và token do flow auth thật cấp khi module có sẵn. Mock Google bên ngoài được phép; không mock locks/transactions của DB.

## Fixture, isolation và quan sát

- DB `cineflow_test`, role cùng tên; không dùng CineFlow/cineflow_dev. Không reset/drop/truncate DB từ test runner.
- Fixture theo UUID ngẫu nhiên mỗi suite: 2 CUSTOMER active, 1 LOCKED, 1 ADMIN; phim PUBLISHED, hall active, suất tương lai; STANDARD/VIP/COUPLE (capacity 1/1/2), inventory AVAILABLE. Giá 80.000/110.000/200.000; thêm đủ ghế cho biên 8/9 chỗ.
- Dùng factory riêng từng ca, không dựa seed có ngày cũ. Khi đã có booking fixtures, cleanup đúng UUID theo FK: payments → items → inventory links/rows → bookings → showtimes → seats → hall/movie/users; chỉ xóa dữ liệu do suite tạo.
- Kiểm tra HTTP status/code/body **và** DB bằng connection riêng sau request hoàn tất; không bọc toàn bộ HTTP test trong một transaction của test vì request dùng connection khác.
- Chạy file tuần tự; ca concurrency chủ động dùng Promise.allSettled với 2 connections/request cùng lúc. Dùng barrier/latch báo đã giữ lock, không chỉ sleep để đoán overlap. Retry stress ít nhất 20 lượt với fixture mới; không biến flakiness thành retry test tự động vô hạn.
- Deadline: unit dùng injected clock; integration chuẩn bị deadline theo clock_timestamp() DB. Ca đúng biên dùng clock seam trong service hoặc giữ lock rồi cho deadline vượt qua trước khi release; không đợi 5 phút thật, không dùng fake timer JS để giả giờ PostgreSQL. Tôn trọng CHECK created_at < hold_expires_at ≤ start_at_snapshot khi tạo fixture hết hạn.
- Mỗi lỗi kỹ thuật/rollback phải kiểm tra không có orphan, không có trạng thái nửa chừng. Không log token, password, cookie hay connection string.

## Auth và middleware (P0)

| ID | Thiết lập / thao tác | Expected result / DB assertions | Owner |
| --- | --- | --- | --- |
| A01 | Login đúng, sai mật khẩu, user LOCKED | Đúng 200 + access + cookie; sai 401 INVALID_CREDENTIALS; locked 403 ACCOUNT_INACTIVE; không tạo session khi từ chối. | A |
| A02 | Access trước/đúng/sau exp, sai chữ ký/type/issuer/audience | Trước exp được phép, từ exp trở đi 401; claims sai bị từ chối; TTL exp-iat=900s. Claims theo A15-03. | A |
| A03 | Refresh trước/đúng/sau 7 ngày | Hết hạn từ exp; 401, không successor. Token mới expiresAt = thời điểm cấp + 7 ngày theo F05. | A |
| A04 | Refresh hợp lệ | 200, access mới, cookie mới; cha revoked/consumed + đúng 1 con cùng user/family atomic, chỉ digest trong DB. | A |
| A05 | Hai refresh cùng token đồng thời | Không bao giờ 2 successor; policy strict đề xuất A15-01: 1 success, request reuse 401 và revoke family; kiểm tra trạng thái cuối, không chỉ đếm response. | A |
| A06 | Dùng lại cha sau rotate; mất response rồi retry | Expected theo A15-01: 401 + family revoked, yêu cầu đăng nhập lại; family thiết bị khác không bị revoke. Chờ A. | A |
| A07 | Inject lỗi sau revoke cha trước insert con | Toàn transaction rollback: cha còn dùng được, không con/orphan; response lỗi generic. | A |
| A08 | Logout, gọi access cũ, dùng refresh cũ | Clear cookie đúng Path, revoke phiên; refresh 401. Hiệu lực access tức thì theo đề xuất A15-02, chờ A. | A |
| A09 | Origin sai/thiếu hoặc thiếu/sai CSRF trên refresh/logout | 403 CSRF_INVALID, không rotation/revoke; Origin đúng + token đúng thành công. OAuth callback theo state riêng. | A |
| A10 | Khóa tài khoản đồng thời refresh/payment | Serialize dưới user lock; sau lock account có hiệu lực không tạo phiên/hold/payment mới, revoke toàn bộ sessions; hold cũ không bị giải phóng sớm. | A+B |
| A11 | Guest, ADMIN, owner khác gọi hold/pay/cancel | Guest 401; ADMIN 403 ROLE_FORBIDDEN; khác owner 403 OWNERSHIP_FORBIDDEN; không lộ snapshot/payment và không ghi DB. | A+B |
| A12 | Cookie/response bảo mật | HttpOnly/Lax/Path chuẩn, Secure HTTPS; token không có trong URL/log; FE access memory; response không passwordHash/tokenHash. | A |

## Hold, expiry và cạnh tranh (P0)

| ID | Thiết lập / thao tác | Expected result / DB assertions |
| --- | --- | --- |
| H01 | CUSTOMER hold STANDARD + VIP + COUPLE | 201; 1 PENDING, 3 items, 4 chỗ, total=390.000; cả 3 inventory HELD cùng booking/deadline; snapshot đủ và đúng giá. |
| H02 | Suất còn >5 phút; giữ ghế | holdExpiresAt = min(decisionTime+300s,startAt), dùng server time sau locks; FE không quyết định deadline. |
| H03 | Suất bắt đầu trong 2 phút / đã bắt đầu | Deadline bằng startAt; tại/sau startAt từ chối 409 SHOWTIME_CLOSED, không hold mới. |
| H04 | Danh sách gồm 1 AVAILABLE + 1 HELD/BOOKED | 409 SEAT_CONFLICT toàn bộ; ghế AVAILABLE không bị giữ, không booking/item mới. Cleanup expired cũ nếu có được commit riêng theo F06. |
| H05 | Hai user cùng hold một ghế đồng thời | Chính xác 1 lần 201 và 1 lần 409; 1 owner inventory, không duplicate booking item/seat claim, cả 2 request kết thúc hữu hạn. |
| H06 | Hai user hold tập [A1,A2] và [A2,A3] đồng thời | Một tập thắng trọn bộ, tập thua không giữ ghế dư; A2 không double-book; no deadlock do khóa đảo thứ tự. |
| H07 | Cùng user/suất tạo hai hold trên hai tập khác nhau | 1 PENDING; request thứ hai 409 ACTIVE_HOLD_EXISTS; partial unique được bảo toàn. Hủy rồi tạo lại được. |
| H08 | Seat IDs trùng, rỗng, sai suất, INACTIVE; tổng capacity 8/9 | Trùng → 400 DUPLICATE_SEAT_ID; rỗng/sai schema → 400; 9 chỗ → 400 CAPACITY_LIMIT; 8 hợp lệ. Ghế sai suất/disabled không bị ghi; mã lỗi chi tiết chốt DTO F11. |
| H09 | Hold chờ showtime lock đến quá start/deadline | Lấy thời gian sau khi lấy lock; không cấp/confirm bằng timestamp cũ của transaction. |
| H10 | Đóng tab/reload hoặc user bị khóa | Hold tồn tại tới deadline, không auto cancel; locked không được pay/hold/cancel; không giải phóng sớm. |
| E01 | Deadline đã qua, gọi seat map/hold/payment/cancel/history | Lazy cleanup EXPIRED + toàn bộ inventory AVAILABLE, bookingId/deadline null; response mutation lỗi 409 HOLD_EXPIRED sau commit cleanup. |
| E02 | Payment tại đúng deadline, hoặc cạnh tranh expiry | Chỉ một trạng thái terminal hợp lệ; tại now>=deadline không SUCCESS; không CONFIRMED với ghế AVAILABLE. |
| E03 | Cancel hold còn hạn, cancel booking CONFIRMED | Còn hạn → CANCELLED + toàn bộ AVAILABLE atomic; confirmed → 409 BOOKING_STATE_CONFLICT, vé/ghế không đổi. Cancel lặp chờ policy F11. |

## Payment, idempotency và transaction (P0)

| ID | Thiết lập / thao tác | Expected result / DB assertions |
| --- | --- | --- |
| P01 | Thanh toán SUCCESS hold còn hạn | 200; 1 SUCCESS có paidAt, CONFIRMED có code đúng CF-[A-Z0-9]{10}, ghế BOOKED/xóa expiry; tổng tiền từ snapshot; commit atomic. |
| P02 | FAILED rồi thử SUCCESS bằng key mới | FAILED có paidAt null, hold vẫn PENDING/HELD còn hạn; key mới có thể SUCCESS; chỉ một SUCCESS cuối. |
| P03 | Cùng booking/key/payload gọi lại, kể cả sau confirm/expiry | Trả đúng HTTP status/payload snapshot cũ; không thêm attempt, không đổi paidAt/code, không nhân doanh thu. Recheck identity/owner trước replay. |
| P04 | Cùng key, đổi outcome hoặc payload có nghĩa | 409 IDEMPOTENCY_CONFLICT; snapshot và số attempt không đổi. Quy tắc canonical hash chờ F11 hoàn thiện. |
| P05 | Replay FAILED cũ sau khi key khác đã SUCCESS | Trả FAILED snapshot cũ, booking vẫn CONFIRMED, không đảo trạng thái. |
| P06 | Hai SUCCESS đồng thời cùng key | Một attempt; cả hai trả cùng kết quả sau commit; không duplicate charge/code. |
| P07 | Hai SUCCESS đồng thời khác key | Một SUCCESS; key thua 409 BOOKING_STATE_CONFLICT, không thêm SUCCESS hoặc giả FAILED. |
| P08 | Expired/cancelled/inactive showtime hoặc LOCKED user + key mới | 409 trạng thái/403 account theo F06; không ghi payment FAILED cho request bị từ chối. Replay đã commit trước INACTIVE vẫn được trả nếu user/owner hợp lệ. |
| P09 | Client sửa amount, seat type, capacity hoặc phụ phí đổi sau hold | Không dùng giá client; payment.amount bằng tổng snapshot đã giữ; số vé theo capacity snapshot. |
| T01 | Inject lỗi sau từng write hold/payment/cancel | Toàn transaction rollback; không orphan items/payment, ghế/booking đồng bộ; lỗi generic không lộ SQL/stack. |
| T02 | Cố tình tạo code collision | Retry an toàn có giới hạn; không trả code trùng, không commit nửa transaction; hết retry không ghi SUCCESS. |
| T03 | Sai FK seat/hall/showtime/booking, capacity/price CHECK | PostgreSQL từ chối; transaction rollback. Test constraints riêng không được thay thế test business service. |
| T04 | Nhiều item, nhiều FAILED + 1 SUCCESS, nhiều replay | Doanh thu chỉ 1 SUCCESS; đếm COUPLE=2, không nhân tổng khi join items/attempts; biên ngày [from,to) Asia/Ho_Chi_Minh. |
| T05 | Lock order user/hall/showtime khi A sửa lịch và B hold/pay | Không lock inversion; INACTIVE chặn hold/pay mới; lịch vẫn bị chiếm; giữ vé CONFIRMED và lịch sử. |

## Điều kiện nghiệm thu

- Foundation F15: test DB riêng, migration thực, guard chống trỏ nhầm DB, ít nhất 1 meaningful integration test, lệnh chạy lại được, secrets ignored.
- Module P0: tất cả ca tương ứng phải chuyển thành executable test và có bằng chứng DB; A15-* được xác nhận; không còn pending policy ảnh hưởng expected result.
- Không tuyên bố các ca planned đã pass chỉ vì skeleton/foundation tests xanh. F15 không triển khai CI/CD.

Hướng dẫn chạy local: [backend/TESTING.md](../backend/TESTING.md).
