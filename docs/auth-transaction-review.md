# F15 — Review hợp đồng Auth và Transaction

Owner: Member B · Reviewer: Member A (`MinhVy0502`). Ngày lập: 2026-12-03.
Trạng thái: B đã rà soát; các đề xuất dưới đây **chờ A xác nhận**, không coi là quyết định chung.

Đã gửi yêu cầu xác nhận cho A tại [issue #15](https://github.com/MinhVy0502/CineFlow/issues/15#issuecomment-7353538739). Chưa nhận phản hồi tại thời điểm lập tài liệu.

## Căn cứ và phạm vi

- F05: [Data Dictionary](data-dictionary.md), [ERD](erd.md), schema/migration F10.
- F09: `backend/src/app.ts`, middleware lỗi, cấu hình CORS và test nền tảng.
- F11: [OpenAPI](openapi.yaml) từ PR #26; Auth có DTO nhưng còn `planned`, Booking/Payment vẫn có placeholder của B.
- F06 [Data Contract](data-contract.md) là bản tổng hợp thống nhất mới hơn các đoạn PROPOSED trong F04.

F15 chuẩn bị hợp đồng và kiểm thử, không triển khai Auth/Booking/Payment. Nhánh từ develop, không phụ thuộc PR #29/F12 đang chờ merge. Không có middleware auth thực trong F09; CORS hiện có không thay thế xác thực/CSRF.

## Baseline đã xác nhận trong F05/F06

| Hạng mục | Hợp đồng và cách kiểm chứng |
| --- | --- |
| Access | JWT 15 phút, memory FE. Test chữ ký, `exp`, token type; không nhận refresh token làm access token. |
| Refresh | JWT 7 ngày **kể từ lúc cấp từng token** theo F05; DB chỉ lưu digest, một family cho mỗi phiên thiết bị. Không tự thêm hạn tuyệt đối cho family khi chưa thống nhất. |
| Rotation | Khóa user rồi refresh session, kiểm tra ACTIVE/expiry/revocation, consume cha và tạo đúng một con trong cùng transaction. `parent_id` unique, composite FK giữ cùng user/family. DB constraint là lớp bảo vệ, không thay thế logic revoke/reuse. |
| Cookie | `refreshToken`, HttpOnly, SameSite=Lax, Secure khi HTTPS, Path=/api/v1/auth; xóa cookie với cùng scope. |
| CSRF | POST refresh/logout bắt buộc Origin allowlist + X-CSRF-Token; cookie và header nằm cùng security requirement trong OpenAPI (AND). Bootstrap `/auth/csrf`; OAuth callback dùng state/nonce/PKCE riêng. |
| Account lock | Kiểm tra ACTIVE hiện tại; khóa user và revoke toàn bộ refresh sessions atomic. Hold cũ tồn tại đến expiry; request mới refresh/hold/payment/cancel bị 403. |
| Quyền | Chỉ CUSTOMER active hold/pay/cancel của mình; ADMIN không đặt vé. Xác thực/ownership trước khi trả idempotency snapshot. |
| Writer locks | users → halls (nếu cần) → showtimes → bookings → showtime_seats; khóa nhiều ID theo thứ tự tăng dần. Không gọi Google/I/O ngoài DB khi đang giữ lock. |
| Deadline | Lấy clock_timestamp() sau locks; min(decision time + 5 phút, startAt). `now >= deadline` là hết hạn. |
| Atomicity | Hold ghi booking + items + HELD; success ghi payment + CONFIRMED + code + BOOKED; expiry/cancel nhả toàn bộ ghế đúng booking. Cleanup expiry phải commit trước khi trả 409 HOLD_EXPIRED. |
| Replay | Sau identity/owner, tra booking/key trước khi từ chối terminal; cùng hash trả snapshot cũ; khác hash 409. FAILED key cũ replay FAILED, lần thử mới dùng key mới. |

## Cần A xác nhận trước khi triển khai Auth

| ID | Điểm chưa đủ rõ | B khuyến nghị để A review |
| --- | --- | --- |
| A15-01 | Reuse token đã consume; retry mất response/đa tab | Strict one-time rotation, reuse revoke cả family rồi 401; không grace window cho MVP. FE single-flight, phối hợp tab; retry token cũ sau mất response phải đăng nhập lại. Chấp nhận tradeoff này cần A xác nhận. |
| A15-02 | Access token sau logout | Đưa session/family identifier vào access JWT và kiểm tra family còn phiên active ở protected request để logout có hiệu lực ngay. Nếu A chọn chỉ chờ access hết 15 phút phải ghi rõ và đổi expected result. Không kiểm tra riêng đời refresh cha đã revoke vì rotation hợp lệ không nên vô hiệu hóa access sớm ngoài ý muốn. |
| A15-03 | Claims và clock skew | Chốt issuer/audience, token type và algorithm allowlist; không cho algorithm từ client quyết định. Đề xuất zero leeway trong test, runtime skew nhỏ phải thống nhất trước. |
| A15-04 | CSRF bootstrap và Origin thiếu | Token gắn phiên, trả no-store cho Origin hợp lệ; thiếu/sai Origin trên cookie mutations → 403. Login/register thiết lập phiên cũng kiểm tra Origin. OAuth callback không yêu cầu X-CSRF-Token, nhưng bắt buộc state gắn browser và one-time. |
| A15-05 | Middleware interface | Identity đã xác minh cung cấp userId/role/session context; route dùng authenticate → authorize role → validate input → controller/service. Service recheck ACTIVE + owner dưới lock; trả lỗi qua error handler F09. Never trust userId/role/amount từ body. |
| A15-06 | Retry lock/deadlock và timeout | Không retry mutation mù; đề xuất tối đa 2 retry cho deadlock/serialization failure chỉ khi transaction rollback hoàn toàn và thao tác an toàn. F12 đang đề xuất timeout client 2s dùng chung, cần review cùng thời gian chờ lock và interactive transaction trước booking concurrency. |

## Điểm F11 còn phải tích hợp

- B phải hoàn thiện schemas hold/payment/ticket/report; chốt giới hạn và canonicalization `idempotencyKey`/request hash, loại trừ field không có nghĩa khỏi hash theo một quy tắc thống nhất.
- F06 đã chốt payload payment `{ outcome, idempotencyKey }`; lỗi validation/auth/state trước attempt không được giả thành payment FAILED.
- Cancel lặp khi đã CANCELLED chưa chốt ở bản F04 cũ: đề xuất 200 trạng thái cũ cho đúng owner; chờ xác nhận trước test hợp đồng.
- Thống nhất dùng error codes F06, không để tên lỗi driver/SQL trong HTTP response.

## Phân biệt bằng chứng hiện có

F15 có test thật HTTP `/ping`, transaction commit/rollback users + refresh_sessions và UNIQUE(parent_id) khi insert đồng thời. Test constraint **không chứng minh** refresh rotation endpoint, TTL/reuse policy hoặc chống double booking ở service đã hoàn thành. Toàn bộ ca nghiệp vụ tiếp theo nằm trong [test-plan.md](test-plan.md).

- [x] B đối chiếu F05/F09/F11 và F06.
- [x] Bộ kiểm thử DB riêng chạy local.
- [ ] A xác nhận A15-01–06 và các expected result phụ thuộc quyết định.
- [ ] A/B tích hợp hợp đồng cuối vào OpenAPI trước triển khai module.
