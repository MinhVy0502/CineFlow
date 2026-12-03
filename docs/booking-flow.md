# CineFlow — Booking Flow & Transaction Design

| Thuộc tính | Giá trị |
|---|---|
| Task | F04 – System Architecture & Booking Flow (P0) |
| Phiên bản | v1.0 – bản thiết kế để review |
| Ngày soạn | 01/12/2026 |
| Owner | Member B (`minhhuy5462`) |
| Reviewer | Member A (`MinhVy0502`) |
| Đích lưu | `docs/booking-flow.md` |
| Trạng thái | DRAFT / IN REVIEW – chưa được A duyệt F04 |
| Tài liệu đi kèm | [architecture.md](architecture.md) |

## 1. Căn cứ và phạm vi

Áp dụng SRS v1.0 FR-09–19, NFR-01/02/03/04/08, Decision Log F01 D01–D09 và phản hồi A ngày 30/11/2026; lựa chọn F04 của B ngày 01/12/2026. Chi tiết mới gắn PROPOSED, chưa xem là A đã duyệt. BASELINE là quyết định F01; B-CONFIRMED là lựa chọn F04 chờ A review. Chỉ mô tả thiết kế; không mã nguồn thực thi, schema cuối, migration, CI/CD hay deployment. Không thu thập thông tin thẻ hoặc tiền thật. Mã vé là booking code duy nhất, không yêu cầu QR.

## 2. Quy tắc nghiệp vụ và dữ liệu logic

| Quy tắc | Thiết kế |
|---|---|
| Quyền | Guest xem phim/suất/sơ đồ công khai; chỉ CUSTOMER active giữ ghế/thanh toán/hủy hold của mình. ADMIN chỉ quản trị, xem booking theo quyền. |
| Đơn vị đặt | Một record seat STANDARD/VIP capacity 1; COUPLE capacity 2 và đặt nguyên cặp. Tổng capacity từ 1 đến 8, không đếm theo số row. |
| Thời hạn | Tối đa 5 phút; F04-C01 rút ngắn đến thời điểm suất bắt đầu, không tạo/confirm sau khi bắt đầu. |
| Giữ ghế | Tất cả hoặc không ghế nào; một hold active/user/showtime; không sửa ghế trong hold; hủy cũ rồi tạo mới. |
| Hết hạn | Lazy expiration; cả booking EXPIRED và toàn bộ ghế của booking được giải phóng atomic. |
| Thanh toán | Mock SUCCESS/FAILED; FAILED được thử lại khi còn hạn, không tự nhả ghế; SUCCESS atomic với CONFIRMED/BOOKED. |
| Hủy | Chỉ hủy hold PENDING hợp lệ; không hủy booking CONFIRMED. Thoát trang không tự hủy. |
| Giá | VND nguyên, server tính từ giá suất + phụ phí DB, snapshot tại hold; không tính lại lúc trả tiền. |
| Báo cáo | Chỉ payment SUCCESS; số vé theo tổng capacity snapshot; UTC lưu trữ, Asia/Ho_Chi_Minh khi nhóm ngày/tháng. |

### 2.1. Quyền sở hữu dữ liệu (không phải schema vật lý)

| Dữ liệu | Trách nhiệm |
|---|---|
| movies/halls/seats/showtimes | A quản trị, không phá lịch sử đã phát sinh booking |
| seat_type_surcharges | A/B thống nhất schema và giá seed; không UI admin chỉnh phụ phí trong MVP |
| showtime_seats | A tạo đúng ghế của hall khi tạo suất, AVAILABLE; B sở hữu state/booking link/expiry |
| bookings, booking_items | B tạo PENDING/transition, mã vé, giá/capacity snapshot |
| payments | B ghi từng attempt, xử lý idempotency và SUCCESS duy nhất |
| users, oauth_accounts, refresh_sessions | A; B sử dụng identity/role đã được xác minh và hợp đồng đọc trạng thái |

## 3. Booking Activity Diagram

```mermaid
flowchart TD
    START([Bắt đầu]) --> MOVIE[Chọn phim và suất chiếu]
    MOVIE --> MAP[Xem sơ đồ ghế REST]
    MAP --> AUTH{Customer đã đăng nhập?}
    AUTH -->|Không| LOGIN[Đăng nhập]
    LOGIN --> MAP
    AUTH -->|Có| SELECT[Chọn 1 đến 8 chỗ ngồi]
    SELECT --> HOLD[Gửi hold request]
    HOLD --> CHECK{Hold hợp lệ?}
    CHECK -->|Không| CONFLICT[Hiển thị lỗi / 409 thì refetch]
    CONFLICT --> MAP
    CHECK -->|Có| PENDING[Booking PENDING, ghế HELD, snapshot giá]
    PENDING --> ACTION{Hành động tiếp theo}
    ACTION -->|Hủy| CANCEL[Transaction hủy hold và nhả ghế]
    ACTION -->|Hết hạn| EXPIRE[Lazy expiration khi có request]
    ACTION -->|Thanh toán| PAY[Mock Payment và Idempotency Key]
    PAY --> REPLAY{Đã xử lý cùng key?}
    REPLAY -->|Có, cùng payload| OLD[Trả kết quả đã lưu]
    REPLAY -->|Có, khác payload| BADKEY[409 Idempotency conflict]
    REPLAY -->|Chưa| VALID{Hold còn hạn và thuộc customer?}
    VALID -->|Hết hạn| EXPIRE
    VALID -->|Không hợp lệ khác| DENY[Từ chối theo quyền / trạng thái]
    VALID -->|Có| RESULT{Mock outcome}
    RESULT -->|FAILED| FAIL[Ghi payment FAILED]
    FAIL --> ACTION
    RESULT -->|SUCCESS| DONE[Atomic: SUCCESS + CONFIRMED + BOOKED + code]
    DONE --> TICKET[Hiển thị Booking Code và lịch sử]
    CANCEL --> END([Kết thúc])
    EXPIRE --> END
    BADKEY --> END
    DENY --> END
    OLD --> END
    TICKET --> END
```

Frontend lấy lại trạng thái khi quay lại trang; reload/đóng tab không hủy. Nhánh replay trả đúng kết quả của attempt trước (kể cả FAILED), không được tái thực hiện thanh toán. Sau replay client có thể đọc trạng thái booking hiện tại riêng nếu cần.

## 4. State machines

### 4.1. Showtime Seat

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE: Khởi tạo inventory (A)
    AVAILABLE --> HELD: Hold thành công (B)
    HELD --> AVAILABLE: Cancel hoặc expire toàn booking
    HELD --> BOOKED: Payment SUCCESS atomic
    BOOKED --> [*]: Kết thúc vòng đời suất
```

AVAILABLE không có hold/booking link; HELD thuộc đúng booking PENDING, có expiresAt; BOOKED thuộc booking CONFIRMED, xóa thông tin expiry không còn cần (chi tiết schema F05). HELD hết hạn có thể còn lưu vật lý cho đến request kích hoạt lazy cleanup, nhưng không còn được coi là hold hợp lệ. BOOKED không quay AVAILABLE trong MVP.

### 4.2. Booking

```mermaid
stateDiagram-v2
    [*] --> PENDING: Hold thành công
    PENDING --> PENDING: Payment FAILED còn hạn
    PENDING --> CONFIRMED: Payment SUCCESS atomic
    PENDING --> CANCELLED: Customer hủy khi còn hạn
    PENDING --> EXPIRED: Deadline tới hoặc suất bắt đầu
    CONFIRMED --> [*]
    CANCELLED --> [*]
    EXPIRED --> [*]
```

Không thêm FAILED vào Booking; FAILED thuộc Payment. Hủy sau expiry: trả 409 hoặc kết quả terminal theo contract F06; không chuyển EXPIRED thành CANCELLED. Lặp cancel đã CANCELLED có thể trả 200 trạng thái cũ (PROPOSED); confirm/cancel khác quyền không được bypass.

### 4.3. Payment attempt (thiết kế MVP)

```mermaid
stateDiagram-v2
    [*] --> SUCCESS: Attempt hợp lệ, mock thành công
    [*] --> FAILED: Attempt hợp lệ, mock thất bại
    SUCCESS --> [*]
    FAILED --> [*]
```

PROPOSED: mock đồng bộ, lưu attempt terminal SUCCESS hoặc FAILED trong một transaction, không cần trạng thái PENDING được commit riêng vì không có gateway bên ngoài. Nếu F05 chọn enum có PENDING để dự phòng, MVP không cần tạo PENDING tồn tại qua request. Retry business FAILED dùng key mới; replay cùng key không thay đổi status. Không có refund; không ghi payment SUCCESS nếu booking hết hạn, bị hủy hoặc đã confirmed bởi key khác. Một attempt bị từ chối trước khi xử lý (vd hold hết hạn) không phải giao dịch tiền thành công/thất bại; có cần lưu rejection key riêng hay không chốt F06.

## 5. Giá, thời hạn, dữ liệu trả về

- STANDARD = base_price + surcharge_STANDARD.
- VIP = base_price + surcharge_VIP.
- COUPLE = 2 × base_price + surcharge_COUPLE (phụ phí cả cặp, chỉ một lần).
- Booking total = tổng unit_price của từng inventory item đã snapshot. Ticket count = tổng capacity snapshot. Kiểm tra giá không âm và không overflow; F05 chốt kiểu dữ liệu/giới hạn (VND nguyên theo D02).
- Ví dụ minh họa, không phải giá seed đã duyệt: base 80.000; STANDARD +0; VIP +20.000; COUPLE +30.000. Chọn 2 STANDARD + 2 VIP + 2 COUPLE = 8 chỗ/6 record, tổng 740.000 VND. Bất kỳ thay đổi phụ phí sau hold không đổi giá đã snapshot.
- `expiresAt = min(serverNow + 5 phút, showtime.startsAt)` tại thời điểm đã kiểm tra và có lock. Hold còn hiệu lực khi `now < expiresAt` và `now < startsAt` (strict). Ví dụ suất 19:00, hold 18:58 hết 19:00; 19:00 không được tạo/confirm. FE countdown từ `expiresAt` và `serverTime` (ISO 8601), đồng hồ monotonic local cho hiển thị; không dùng giờ máy khách để phê duyệt payment. PROPOSED trả serverTime mới gần lúc gửi response và refetch khi countdown về 0.

## 6. Quy tắc transaction và concurrency (PROPOSED cụ thể hóa F04-D05)

### 6.1. Vì sao cần một thứ tự khóa chung

Seat-ID sorting thôi chưa đủ: expiry có thể cần nhả toàn bộ ghế của booking trong khi payment khóa booking trước. Để đơn giản cho MVP, đề xuất serialize **thao tác ghi trong một showtime** bằng row lock showtime. Đây là thiết kế bổ sung chờ A review, không thay F01 row locking. Không cần Redis hoặc queue; các suất khác có thể chạy song song.

Thứ tự lock:

1. Nếu nghiệp vụ cần user/hall lock, lấy trước showtime theo quy tắc architecture.md (không lấy ngược sau booking/seat; hall lock cho thao tác lịch của A). Truy vấn read-only để xác định ID trước transaction được phép, nhưng phải recheck dưới lock.
2. Lock row `showtimes` theo ID (mỗi booking chỉ một suất). Các thao tác create hold, cancel, payment, expiry, thay đổi cấu trúc showtime có ảnh hưởng inventory đều dùng cùng thứ tự.
3. Lock các row booking hiện có liên quan theo thứ tự booking ID ổn định.
4. Lock các row `showtime_seats` cần thiết, bao gồm toàn bộ ghế của booking expired liên quan, theo thứ tự seat ID ổn định. Không khóa thêm booking mới sau khi đã giữ seat lock; xác định tập cần khóa trước dưới showtime lock.
5. Sau lock, lấy thời gian hiện tại (không dùng PostgreSQL transaction-start timestamp để quyết định deadline sau khi chờ lock). Recheck quyền, trạng thái, giới hạn, ownership. Dùng cùng tx client, commit atomic; lỗi kỹ thuật rollback.

Khi lazy expiration phát hiện expired hold, cleanup được commit thành công trước khi trả lỗi nghiệp vụ cho request đó. Không throw làm rollback cleanup đã định giữ. Nếu một hold mới bị conflict, không tạo booking/seat mutation của hold mới; cleanup của booking cũ có thể vẫn commit. Tách phần quyết định/lưu trạng thái khỏi việc map kết quả HTTP; không gửi response trước commit. Với lỗi kỹ thuật, rollback toàn bộ và có thể retry giới hạn nếu safe. Đảm bảo transaction ngắn, không gọi mạng ngoài.

**PROPOSED time semantics:** deadline đánh giá tại thời điểm quyết định update cuối trong transaction sau locks; cần lấy lại thời gian trước bước confirm cuối nếu đã xử lý lâu. Không đảm bảo thời điểm HTTP response/commit quan sát ngoài luôn trước giờ chiếu; hợp đồng dùng decision-time dưới lock. A review nếu yêu cầu chặt hơn.

### 6.2. Invariants cần chuyển sang F05/F06

| Invariant | Cách bảo vệ đề xuất |
|---|---|
| Một row inventory trên mỗi showtime/seat | PK hoặc unique (showtime_id, seat_id) |
| Ghế thuộc hall của suất | FK/constraint phù hợp hoặc kiểm tra atomic + test; A khởi tạo đúng inventory |
| Một hold active/user/showtime | Sau cleanup, chỉ một PENDING trên (user, showtime); partial unique index WHERE status=PENDING (không dùng now() trong predicate); check dưới showtime lock |
| Một payment SUCCESS/booking | Partial unique index WHERE status=SUCCESS + transaction |
| Một attempt/booking/key | Unique (booking_id,idempotency_key), lưu fingerprint payload/canonical response |
| Một booking code duy nhất | Unique constraint; sinh code khi confirm, xử lý collision có giới hạn |
| Seat-state consistency | CHECK cho field/nullability; transaction bảo vệ liên bảng; không chỉ dựa frontend |
| Tổng capacity ≤ 8; COUPLE không chia | Validate seatIds unique, type/capacity/physical placement; snapshot capacity; F05 chốt constraint |
| Tiền nhất quán | Amount payment = booking snapshot total; giá không âm; không nhận số tiền client làm nguồn sự thật |

Partial indexes và các constraint có thể cần SQL bổ sung trong migration F10; **chưa viết SQL/migration tại F04**. Locking policy chỉ đảm bảo khi mọi writer (A và B) tuân thủ; F06 phải ghi rõ contract, F15 kiểm thử PostgreSQL thật. Isolation level đề xuất READ COMMITTED với explicit locks và constraints; F05/F10 xác minh behavior và chọn policy retry phù hợp.

## 7. Sequence — xem ghế và giữ ghế

```mermaid
sequenceDiagram
    actor C as Customer
    participant FE as React / TanStack Query
    participant API as Booking Controller
    participant S as Booking Service
    participant DB as PostgreSQL
    C->>FE: Chọn suất
    FE->>API: GET showtime seats
    API->>S: getAvailability(showtimeId)
    S->>DB: Cleanup expired bookings nếu cần; read consistent inventory
    DB-->>S: Seat states + prices
    S-->>FE: Seat map + serverTime
    C->>FE: Chọn ghế
    FE->>API: POST bookings/hold (seatIds)
    API->>API: Auth, role, Zod validation
    API->>S: hold(customerId, showtimeId, seatIds)
    S->>DB: Begin; lock showtime, related bookings, seats sorted
    S->>DB: Recheck time, expire old holds, validate capacity and availability
    alt All seats available and no active hold
        S->>DB: Create PENDING booking + price/capacity snapshot
        S->>DB: Mark all selected seats HELD and link booking
        S->>DB: Commit
        S-->>FE: 201 bookingId, items, totalAmount, expiresAt, serverTime
    else Conflict or active hold exists
        S->>DB: No new hold writes; commit safe cleanup if performed
        S-->>FE: 409 with stable error code
        FE->>API: Refetch seat map
    end
```

### 7.1. Hold operation (logical steps)

- Validate actor CUSTOMER active and input shape, non-empty unique seatIds. Reject duplicates instead of silently deduplicating. Validate showtime exists and all IDs belong to its inventory. F06 distinguishes invalid input (400) vs not found (404) vs conflict (409).
- Transaction follows section 6, expires old related PENDING bookings (including existing user hold), checks whether current user has another active hold for this showtime. If yes return 409 with own booking ID (PROPOSED safe detail) so FE may resume or cancel. Never reveal another customer's booking ID in public seat map.
- Check sum capacity, actual showtime and seat status, price from server; all or nothing. Create PENDING booking, items snapshot and mark HELD with same expiry/link. No payment attempt yet. Response contains bookingId, state, selected items, total and times. Server verifies showtime is still bookable after lock.
- PROPOSED if POST hold response lost: use own PENDING lookup/history to resume; do not auto-retry hold creating duplicates. Unique pending guard returns own active hold reference, no new hold.

### 7.2. Lazy expiration and availability

```mermaid
sequenceDiagram
    participant R as Seat read / Hold / Payment / Cancel request
    participant B as Booking Service
    participant DB as PostgreSQL
    R->>B: Request related to showtime
    B->>DB: Begin and lock showtime
    B->>DB: Identify expired PENDING bookings using current time
    B->>DB: Lock related booking rows then all their seat rows in order
    B->>DB: Recheck expiry and ownership
    B->>DB: Set EXPIRED and release only HELD rows owned by expired bookings
    B->>DB: Commit cleanup or continue same transaction safely
    B-->>R: Fresh availability or correct terminal response
```

Availability may trigger housekeeping without changing a valid hold; GET itself does not create booking or perform user-controlled mutation. PROPOSED use fast read when no expired holds detected, with consistent snapshot; when expiration needed follow same lock order and re-read. Always compute effective status from server time; if DB cleanup fails do not advertise unverified availability as authoritative. No scheduled job in MVP; expired records may remain physically HELD during idle periods but are reclaimed when relevant requests occur. Read booking history/detail must show effective expiry (or cleanup via same policy) so customer cannot see an expired hold as payable. Cache-control no-store for dynamic seat map/private booking/auth responses; GET must not leak hold owner or token.

## 8. Sequence — Mock Payment & idempotency

```mermaid
sequenceDiagram
    actor C as Customer
    participant FE as Checkout
    participant P as Payment Service
    participant B as Booking Service
    participant DB as PostgreSQL
    C->>FE: Chọn mock SUCCESS hoặc FAILED
    FE->>P: POST payment (bookingId, outcome, idempotencyKey)
    P->>DB: Authenticate/authorize owner; begin and lock showtime then booking
    P->>DB: Lookup attempt by booking + key
    alt Existing key and same canonical payload
        P->>DB: End transaction (no new payment)
        P-->>FE: Replay original attempt result
    else Existing key but different payload
        P->>DB: End transaction
        P-->>FE: 409 idempotency conflict
    else New key
        P->>B: Lock relevant seats in stable order using same tx
        B->>DB: Recheck time, owner, PENDING, seat links
        alt Hold expired or showtime started
            B->>DB: EXPIRED + release owned HELD seats if still PENDING
            P->>DB: Commit cleanup
            P-->>FE: 409 hold expired / closed
        else Other invalid state
            P->>DB: No new payment, end transaction
            P-->>FE: 409 state conflict
        else Mock FAILED while valid
            P->>DB: Insert FAILED attempt and replay metadata
            P->>DB: Commit; booking remains PENDING
            P-->>FE: FAILED result, retry allowed if still valid
        else Mock SUCCESS while valid
            P->>DB: Insert SUCCESS attempt with snapshot amount
            P->>B: Confirm booking + set all seats BOOKED + code in same tx
            P->>DB: Commit
            P-->>FE: SUCCESS, CONFIRMED, bookingCode
        end
    end
```

### 8.1. Replay contract (B-CONFIRMED + PROPOSED detail)

1. Require authentication and booking ownership before replay; never return another user's stored result. Validate input shape and canonical fingerprint (at least outcome, booking scope; ignore irrelevant transport fields). Key provided by client, format/length limit F06.
2. Under booking lock lookup existing attempt **before** rejecting CONFIRMED/EXPIRED or elapsed hold. Same key + same payload returns original result (status/response contract F06), even if booking later changes. Same key + changed payload -> 409. Replay never causes new SUCCESS or extends hold.
3. New key checks current state, expiry, showtime and seat ownership. For confirmed booking with a different key return 409 (not charge again). An existing FAILED attempt replay after later SUCCESS still returns that attempt's FAILED snapshot; FE can fetch current booking separately.
4. Store outcome, fingerprint, response facts (amount, code, original attempt status etc.) atomically with effect; don't store secrets. Network timeout before response: FE reuses same key and payload for transport retry. Explicit new payment attempt after FAILED uses new key; disable double-click while request pending. Do not trust client amount or emulate real payment instruments.
5. Unique constraint protects against multiple SUCCESS even with multiple different keys. If uniqueness/serialization exception occurs, rollback and re-read/retry safely, map conflict; never assume exception itself means original request succeeded. No external service in transaction.

**Review detail:** persist only accepted payment attempts initially; whether to replay cached 409/validation errors, retention, HTTP status for mock FAILED (propose 200/201 with business status FAILED, rather than generic 500) and exact response envelope are F06/F11 decisions. Rejected request cannot create revenue.

## 9. Cancel flow and concurrent operations

```mermaid
flowchart TD
    C[Customer requests cancel] --> A{Authenticated owner?}
    A -->|No| ERR[401 / 403 or safe 404]
    A -->|Yes| L[Transaction: lock showtime, booking, seats]
    L --> S{Booking status and time}
    S -->|CONFIRMED| X[409: paid cancellation not allowed]
    S -->|CANCELLED| Y[Return existing terminal state - proposed]
    S -->|EXPIRED or elapsed PENDING| E[Expire if needed, release owned seats, commit]
    E --> Z[409 / terminal response per F06]
    S -->|Valid PENDING| K[Set CANCELLED and release all owned HELD seats]
    K --> M[Commit and return success]
```

Payment and cancel race: common locks serialize; if SUCCESS commits first cancel rejects, if cancel commits first payment new key rejects. Payment and expiry race: recheck current time after lock; expiry wins if deadline elapsed before decision, valid confirmed booking never expired by cleanup. Cancel releases only rows that still belong to that booking; never release BOOKED or another booking's seats. Account lock prevents new protected actions; what happens to existing holds when admin locks account (leave until expiry vs immediate release) is PROPOSED open for A review; recommend leave until expiry for MVP, no payment while inactive. If strict immediate disable with concurrent payment needed, synchronize account row before showtime lock; F05/F06 refine.

## 10. FE integration and logical API contract

API prefix `/api/v1` from SRS, proposed details below for F06/F11, not final schema or implemented endpoint.

| Operation | Actor / input | Output minimum |
|---|---|---|
| GET /showtimes/:id | Public; showtime ID | movie/hall, start/end, basePrice, status, bookable flag (proposed) |
| GET /showtimes/:id/seats | Public; showtime ID | seatId, row/position, type, capacity, status, unit price, serverTime; no other user's link |
| POST /bookings/hold | CUSTOMER; showtimeId, seatIds[] | 201 bookingId, PENDING, item snapshots, totalAmount, expiresAt, serverTime |
| POST /bookings/:id/payments | CUSTOMER owner; outcome, idempotencyKey | attempt status, booking status at attempt, amount, bookingCode on SUCCESS |
| POST /bookings/:id/cancel | CUSTOMER owner; booking ID | terminal booking status; release result |
| GET /me/bookings, /me/bookings/:id | CUSTOMER owner | own history, item snapshot, status, code if confirmed |
| GET /admin/bookings, /admin/bookings/:id | ADMIN | read/filter; no paid cancel |
| GET /admin/statistics/revenue | ADMIN; from,to,groupBy=day or month | totalRevenue, confirmedBookings, totalTickets, time buckets |

Frontend polling 10 seconds while seat selection active, refetch on focus and 409, invalidate after hold/cancel/payment. When a selected seat becomes unavailable, show change and allow reselection; don't submit it silently. Hold countdown display only; upon expiry fetch booking and refresh map; browser leave not cancellation. Price on map is estimate until backend snapshot. Do not expose private query cache across account switches. UI labels distinguish local SELECTED from persisted HELD/BOOKED.

| HTTP | Suggested error codes (PROPOSED F06/F11) |
|---|---|
| 400 | VALIDATION_ERROR, DUPLICATE_SEAT_ID, CAPACITY_LIMIT |
| 401 | AUTH_REQUIRED, TOKEN_EXPIRED |
| 403 | ROLE_FORBIDDEN, ACCOUNT_INACTIVE, OWNERSHIP_FORBIDDEN (or safe 404) |
| 404 | SHOWTIME_NOT_FOUND, BOOKING_NOT_FOUND |
| 409 | SEAT_CONFLICT, ACTIVE_HOLD_EXISTS, HOLD_EXPIRED, SHOWTIME_CLOSED, BOOKING_STATE_CONFLICT, IDEMPOTENCY_CONFLICT |
| 500/503 | INTERNAL_ERROR / SERVICE_UNAVAILABLE (no internal DB details) |

Error envelope per SRS `{ "error": { "code": "...", "message": "..." } }`. F06 confirms exact codes, structured details (e.g. own active booking ID), status for invalid seat association, replay header and date formatting.

## 11. Revenue and reporting

Read confirmed financial facts from SUCCESS payment with `paidAt` (SRS proposal, A/B review F06). Sum amount; count distinct confirmed booking IDs; sum capacity snapshot of items from qualifying bookings, not multiplied by joined payment attempts. One COUPLE = 2 tickets. Report day/month in Asia/Ho_Chi_Minh, persisted timestamps UTC. PROPOSED use half-open interval `[from,to)` converted from selected local calendar boundaries into UTC; no ambiguous inclusive end; fill zero buckets only if A agrees; pagination/limits F11. Exclude FAILED, PENDING, EXPIRED, CANCELLED; no refund or actual money transfer. Booking history remains unchanged when movie metadata/price changes; snapshot any additional display fields in F05 if needed.

## 12. Edge cases and acceptance scenarios (design for F15/later development)

| ID | Scenario | Expected |
|---|---|---|
| T01 | Two customers concurrently hold same seat | Exactly one PENDING holds seat; other 409; no duplicate allocation |
| T02 | Two requests for overlapping sets in reversed seat order | Stable locks; no partial holds; one wins or both succeed only if disjoint |
| T03 | Two disjoint concurrent holds same user/showtime | At most one active PENDING; other 409 with own resume option |
| T04 | One unavailable among selected seats | No new booking or partial HELD set; old expired cleanup may persist |
| T05 | 4 COUPLE / 5 COUPLE | 8 accepted if available / 10 rejected; each couple indivisible |
| T06 | Hold at 18:58, showtime 19:00 | Expiry 19:00; reject at or after cutoff |
| T07 | Hold expires with many seats, another request targets one | Old booking EXPIRED and all owned seats released before new hold; no orphan |
| T08 | Payment after expired hold | No SUCCESS; cleanup persists even though HTTP 409 |
| T09 | Mock FAILED then retry with new key before expiry | FAILED remains, new SUCCESS once; CONFIRMED and BOOKED atomic |
| T10 | Same key and payload replay after success/expiry | Original attempt returned; no second payment, no new hold |
| T11 | Same key changed outcome | 409; original effect unchanged |
| T12 | Concurrent payment with different keys | At most one SUCCESS and one code; other state conflict |
| T13 | Payment and cancel concurrent | Only consistent terminal result wins; no paid release |
| T14 | DB failure between payment insert and seat update | Whole business transaction rolls back; no partial SUCCESS |
| T15 | Admin/account of another user attempts hold/pay | Reject unauthorized; no state mutation or private response |
| T16 | Locked customer tries protected action | Denied; refresh sessions revoked; account race policy reviewed |
| T17 | Change price after hold | Payment amount remains snapshot total |
| T18 | Client closes/reopens checkout | Hold remains if valid; backend state/time restored |
| T19 | Report midnight local / COUPLE / retries | Correct local date grouping, no duplicate SUCCESS, COUPLE count 2 |
| T20 | A tries alter price/hall or reset inventory after booking | Reject or safe deactivation; preserve history and no competing write |
| T21 | Response lost after successful commit | Same key replay recovers result, no duplicate charge |
| T22 | Hold waiting for lock crosses start/expiry | Recheck actual time after lock; reject stale decision |

These are design acceptance scenarios, not executed tests. Use independent connections against PostgreSQL for concurrency tests in development; mock-only tests insufficient to prove row locking.

## 13. F04 decision record (14 booking-related choices)

All rows B-CONFIRMED, pending A review. Prefix prevents collisions with F01 D01–D09.

| ID | Decision |
|---|---|
| F04-C01 | Cap hold at startsAt; no payment confirmation after start |
| F04-C02 | Multi-seat all-or-nothing, 409 on conflict |
| F04-C03 | One active hold per user/showtime |
| F04-C04 | No editing hold; cancel/rehold |
| F04-C05 | Expire booking and release all owned seats in transaction |
| F04-C06 | Closing tab does not cancel hold |
| F04-D01 | Create PENDING booking at hold |
| F04-D02 | PENDING/CONFIRMED/CANCELLED/EXPIRED |
| F04-D03 | Payment SUCCESS + CONFIRMED + BOOKED atomic |
| F04-D04 | Key scoped to booking; same payload replay; changed payload 409; new attempt new key |
| F04-D05 | Stable seat ID lock order, recheck time/status, rollback failed new allocation |
| F04-E01 | Poll 10s during seat selection, refetch on focus/409 |
| F04-E02 | expiresAt and serverTime from backend |
| F04-E03 | Preserve snapshot price until expiry |

## 14. Review and handoff to F05/F06/F11

| Item | Status / responsible task |
|---|---|
| Booking state/hold rules and frontend synchronization | B confirmed; A review F04 |
| Showtime-level lock + booking/seat hierarchy | PROPOSED; A review F04, then F05/F06 enforce on all writers |
| Expired cleanup commit despite HTTP 409; replay before terminal state check | PROPOSED implementation pattern; A review F04/F06 |
| Payment terminal attempt model; errors/replay retention and cancellation repeat behavior | PROPOSED F05/F06/F11 |
| Capacity placement constraints, unique/partial indexes, snapshots and types | F05/F06; no migration yet |
| Seed surcharge amounts | F05/F06/F10; no admin CRUD |
| Account lock and existing hold behavior; showtime edit policy for expired/active/history | A/B F04/F06 review |
| API status codes and DTOs, time interval boundaries | F06/F11 |
| Testing concurrency, expiry, auth and payment | F15 and later implementation; no test execution claimed |

- [x] Activity and sequence diagrams include success, conflict, failed payment, expiry and replay.
- [x] Seat, Booking, Payment state transitions documented.
- [x] Pricing, capacity, transaction and ownership reconciled with D01–D09.
- [x] Edge cases and review items identified.
- [ ] Member A reviews both F04 documents; record acceptance or revisions.
- [ ] F05/F06 derive schema, constraints and contract from approved design.
- [ ] PR review, merge and GitHub Issue F04 closure verified by team.

F04 deliverable ready for review; do not mark implementation complete. Do not run migration before F06 review and F02 repository foundation. No CI/CD, Docker or deployment work performed.
