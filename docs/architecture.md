# CineFlow — System Architecture

| Thuộc tính | Giá trị |
|---|---|
| Task | F04 – System Architecture & Booking Flow (P0) |
| Phiên bản | v1.0 – bản thiết kế để review |
| Ngày soạn | 01/12/2026 |
| Owner | Member B (`minhhuy5462`) |
| Reviewer | Member A (`MinhVy0502`) |
| Repository | https://github.com/MinhVy0502/CineFlow |
| Đích lưu | `docs/architecture.md` |
| Trạng thái | DRAFT / IN REVIEW – chưa được A duyệt F04 |
| Tài liệu đi kèm | [booking-flow.md](booking-flow.md) |

## 1. Mục tiêu, nguồn và phạm vi

Thiết kế nền tảng cho website đặt vé của một rạp có nhiều phòng chiếu, dùng làm sản phẩm thực tế cho đề tài Booking CI/CD. F04 chỉ bàn giao tài liệu thiết kế; chưa yêu cầu viết chức năng, chạy migration, Docker, CI/CD hay deploy. Phase 1 dự kiến 30/11–02/12/2026; chưa có bằng chứng hoàn thành các task trên GitHub.

Nguồn đối chiếu: `CineFlow_Project_Specification_v1.md` (FR-01–19, NFR-01–09), `CineFlow_Phase_1_Task_Allocation_v1.md` (F04/F05/F06), `CineFlow_F01_Member_B_to_Member_A_AI_Handoff.md`, `f01-member-a-response.md` ngày 30/11 và 24 lựa chọn F04 do B xác nhận ngày 01/12. Khi SRS cũ khác quyết định F01 mới, dùng quyết định mới; F04 không sửa D01–D09.

**Nhãn:** BASELINE = A/B đã thống nhất ở F01 (theo phản hồi A và quyết định B); B-CONFIRMED = B đã chọn tại F04, chờ A review; PROPOSED = chi tiết kỹ thuật mới cần hai bên duyệt; DEFERRED = chốt tại task kế tiếp. Chưa xác minh repo hoặc trạng thái Issue F01 thực tế.

## 2. Baseline kiến trúc và phạm vi

| Thành phần | BASELINE |
|---|---|
| FE | React + TypeScript + Vite, Tailwind CSS, shadcn/ui, React Router, TanStack Query, Zod |
| BE | Node 24.x (>= 24.11.0), Express, TypeScript, ESM, Zod |
| Data | PostgreSQL 18, Prisma 7 + @prisma/adapter-pg + pg |
| Auth | JWT access 15m; JWT refresh 7d, HttpOnly cookie, rotation, lưu hash; Argon2id; Google Authorization Code + PKCE |
| API | REST JSON, Swagger/OpenAPI; prefix `/api/v1` theo SRS (chốt contract F06/F11) |
| Kiến trúc | Modular Monolith + Layered Architecture; frontend feature-based |
| Git | Một repo, main + develop + feature; npm và lockfile |
| Test | Vitest, Supertest; ESLint, Prettier |
| UI | Customer Dark Cinematic; Admin Light; phát triển UI trực tiếp |
| Nghiệp vụ | 1 rạp; STANDARD/VIP/COUPLE; tối đa 8 chỗ/booking; hold tối đa 5 phút; mock payment; booking code; REST refresh; doanh thu mô phỏng |
| Ngoài phạm vi | Không thanh toán thật, không QR bắt buộc, không hủy vé đã thanh toán; chưa CI/CD, Docker, deployment |

D01: COUPLE một record capacity 2, giá 2 × base + phụ phí cả cặp. D02: phụ phí DB `seat_type_surcharges`, seed-only MVP, VND nguyên, snapshot giá/capacity. D03: auth như trên, không tự liên kết email trùng. D04: dừng bán khi bắt đầu suất, nghỉ 15 phút, bảo toàn lịch sử. D05: lazy expiration, retry failed khi còn hạn, transaction/row lock/idempotency, HTTP 400 validation và 409 conflict. D06: ADMIN không đặt vé, revoke refresh session khi khóa. D07: UTC lưu trữ, báo cáo Asia/Ho_Chi_Minh, SUCCESS-only, COUPLE 2 vé, day/month. D08: stack ở bảng trên. D09: repo public, A/B, lịch và Google credentials chưa có (F14 P1, không chặn Phase 1).

## 3. C4 Level 1 — System Context

Sơ đồ C4-style bằng Mermaid flowchart, biểu diễn vai trò và hệ thống ngoài, không phải deployment diagram.

```mermaid
flowchart LR
    G[Guest] -->|Xem phim và lịch chiếu| CF[CineFlow]
    C[Customer] -->|Đăng nhập, giữ ghế, thanh toán mô phỏng, xem vé| CF
    A[Admin] -->|Quản trị dữ liệu và báo cáo| CF
    CF <-->|OIDC Authorization Code + PKCE| GOOGLE[Google Identity Provider]
```

Guest là trạng thái chưa xác thực, không phải role DB. CUSTOMER đặt vé và xem dữ liệu của mình. ADMIN quản trị và xem báo cáo, không đặt vé. Google là hệ thống ngoài duy nhất cần cho Google Login; không có cổng thanh toán thực. Credentials chưa có: thiết kế được nhưng không tuyên bố đăng nhập Google đã chạy.

## 4. C4 Level 2 — Container

```mermaid
flowchart TB
    U[Trình duyệt Guest / Customer / Admin]
    subgraph CF[CineFlow]
        FE[React SPA - TypeScript]
        BE[Express API - Node 24 / TypeScript]
        DB[(PostgreSQL 18)]
    end
    IDP[Google Identity Provider]
    U -->|Giao diện| FE
    FE -->|REST JSON, Bearer access token; cookie cho auth| BE
    BE -->|Prisma / pg / SQL transaction| DB
    U <-->|Redirect và consent| IDP
    IDP -->|Redirect callback qua browser| BE
    BE <-->|Code exchange và xác minh ID token| IDP
```

Container ở đây là đơn vị ứng dụng theo C4, không phải Docker container. FE và BE là hai ứng dụng trong một repo; backend là một process ứng dụng logic, không chia microservice. Dùng một Prisma Client dùng chung mỗi process, adapter/connection pool được quản lý tập trung; transaction client chỉ tồn tại trong phạm vi transaction. Không tạo Prisma Client theo request/module. Không dùng Redis, queue hay worker riêng trong MVP (F04-A03/A04).

**PROPOSED local topology:** FE `http://localhost:5173`, BE `http://localhost:3000`, PostgreSQL local; có thể dùng Vite proxy cho `/api` hoặc explicit CORS với hai origin local. Chốt một cấu hình chạy thực tại F09/F13, dùng nhất quán hostname (`localhost` không trộn `127.0.0.1`). HTTPS khi triển khai thật; không mặc định mô hình cross-site.

## 5. C4 Level 3 — Backend components

```mermaid
flowchart TD
    HTTP[Express app / routes] --> MW[Shared middleware: request context, auth, role, validation, CSRF]
    MW --> AUTH[Auth / Users - A]
    MW --> CAT[Movies / Halls / Seats / Showtimes - A]
    MW --> BOOK[Booking / Seat availability - B]
    MW --> PAY[Payment - B]
    MW --> TICKET[Tickets / History - B]
    MW --> REPORT[Statistics / Dashboard - B]
    MW --> HEALTH[Health - B]
    AUTH --> DATA[Data access / shared Prisma]
    CAT --> DATA
    BOOK --> DATA
    PAY --> DATA
    TICKET --> DATA
    REPORT --> DATA
    HEALTH --> DATA
    BOOK -->|Public read/validation contract| CAT
    PAY -->|Booking transaction operations| BOOK
    TICKET -->|Read contract| BOOK
    REPORT -->|Read projections| BOOK
    REPORT -->|Read projections| PAY
    REPORT -->|Read projections| CAT
    REPORT -->|Read projections| AUTH
    DATA --> PG[(PostgreSQL)]
    AUTH <-->|OIDC| GOOGLE[Google]
    MW -.-> ERR[Central Error Handler]
```

Mỗi nhóm component chứa các module nghiệp vụ riêng; mũi tên giữa module là lời gọi service/public interface trong cùng process, không HTTP nội bộ. Error từ mọi handler/service đi qua error boundary tập trung. Dashboard chỉ tổng hợp dữ liệu đọc, không ghi bảng nghiệp vụ.

### 5.1. Layer trong từng module (F04-A01)

```mermaid
flowchart LR
    R[Route + Middleware] --> C[Controller]
    C --> S[Service]
    S --> RP[Repository]
    RP --> P[Prisma client / transaction client]
    P --> DB[(PostgreSQL)]
```

| Layer | Trách nhiệm | Không làm |
|---|---|---|
| Route | URL, middleware, controller mapping | Viết SQL hoặc nghiệp vụ |
| Validation | Zod, chuẩn hóa input và báo lỗi | Tin role/price gửi từ client |
| Controller | Nhận HTTP, gọi service, trả status/DTO | Giữ transaction hoặc viết SQL |
| Service | Invariant, quyền sở hữu, orchestration, transaction boundary | Phụ thuộc Express Request/Response |
| Repository | Query/lock/persist, nhận tx client khi cần | Tự commit transaction nghiệp vụ |
| Shared infra | Config, Prisma, errors, logger, middleware | Chứa business logic riêng của module |

Module-first: mỗi module có routes/controller/service/repository/validation (tách file khi có trách nhiệm thực tế). Transaction mở ở service điều phối; truyền cùng transaction client vào toàn bộ repository và public operation tham gia. Không lồng transaction độc lập; không gọi Google hay thực hiện I/O mạng khi đang giữ DB lock. Raw SQL có tham số cho row lock/constraint cần thiết, không ghép chuỗi input.

### 5.2. Module ownership và giao diện liên module

| Module | Owner | Trách nhiệm và dữ liệu sở hữu | Public contract logic (tên minh họa) |
|---|---|---|---|
| Auth | A | Register/login/refresh/logout, OAuth, refresh_sessions, oauth_accounts | authenticate, refresh, linkGoogle |
| Users | A | users, profile, account status/role | getActiveUser, lockUser |
| Movies | A | movies, metadata/trạng thái | getPublishedMovie |
| Halls | A | halls, phòng | getHall |
| Seats | A | seats vật lý, type/capacity, sơ đồ; phụ phí seed-only (owner schema review A+B) | getSeatLayout, getSurcharge |
| Showtimes | A | showtimes, lịch/giá, khởi tạo showtime_seats AVAILABLE | getBookableShowtime, initializeInventory |
| Booking | B | showtime_seats trạng thái, bookings, booking_items; availability/hold/cancel/expiry | getAvailability, hold, cancel, expire, confirmWithinTx |
| Payment | B | payments, idempotency; điều phối xác nhận booking | payMock |
| Tickets | B | đọc booking đã xác nhận/mã vé/lịch sử | getMyBookings, getBookingDetail |
| Statistics | B | tổng hợp SUCCESS, vé, day/month | getRevenue |
| Dashboard | B | read model tổng quan | getSummary |
| Health | B (A tích hợp) | liveness/readiness | probe |

**Ranh giới bắt buộc:** A tạo showtime và inventory trong cùng transaction; B sở hữu transition trạng thái sau khởi tạo. A không tự sửa hoặc reset ghế HELD/BOOKED; mọi thay đổi cấu trúc suất đã có booking phải giữ lịch sử. B không tự sửa phim/phòng/giá. Hai bên review schema chung. Không tạo bảng riêng cho Tickets/Dashboard/Revenue chỉ vì có module UI; mã vé nằm ở booking, báo cáo đọc dữ liệu thực. `seat_type_surcharges` chỉ seed trong MVP, không Admin CRUD.

**PROPOSED quy tắc dependency:** public interface/DTO theo module; không import repository private của module khác. Payment điều phối transaction và gọi thao tác booking trong cùng tx; Booking không gọi ngược Payment để tránh vòng phụ thuộc. Statistics/Dashboard chỉ đọc projection, không đi vòng qua HTTP. Các quy tắc khóa dùng chung với Showtime/Users xem mục 8 và booking-flow.md.

## 6. Frontend feature-based architecture

```text
CineFlow/
  frontend/
    src/
      features/       auth, users, movies, halls, seats, showtimes, booking, payment, tickets, statistics, dashboard
      components/     shared UI
      layouts/        CustomerLayout, AdminLayout
      routes/         public / customer / admin
      lib/            API client, query client, auth state, shared utilities
  backend/
    src/
      modules/        auth, users, movies, halls, seats, showtimes, booking, payment, tickets, statistics, dashboard, health
      middlewares/    authentication, authorization, validation, CSRF, errors
      config/         validated environment configuration
      common/         shared errors, types, logging, database infrastructure
    prisma/           schema, migrations, seed (F10)
    tests/            unit / integration (F15)
  docs/               architecture.md, booking-flow.md, erd.md, data-dictionary.md, openapi.yaml, decisions.md
  README.md
  .gitignore
```

Cấu trúc đề xuất; hai npm package độc lập cùng repo theo SRS, không bắt buộc workspaces. F02 kiểm tra repo trước khi thay đổi. A và B cùng làm full-stack theo feature; phân công foundation FE/BE riêng không thay ownership sau Phase 1.

TanStack Query quản lý server state; query keys phân biệt showtime/booking/user, invalidate khi hold/cancel/payment; clear dữ liệu riêng tư khi logout/đổi user. Local UI state quản lý ghế đang chọn. API client dùng một luồng refresh tập trung; không retry vô hạn 401; không tự retry mutation nếu không có idempotency. Poll 10 giây khi trang chọn ghế hoạt động; refetch khi focus hoặc 409; không polling ngoài trang. Countdown từ expiresAt + serverTime, không làm căn cứ backend. Route guards chỉ hỗ trợ UX. Guest xem dữ liệu công khai; booking bắt buộc CUSTOMER. Admin UI tách route, theme và layout. Tên route cuối do F03/F06 chốt.

## 7. Authentication & Security

### 7.1. Email/password và refresh

```mermaid
sequenceDiagram
    participant U as Browser
    participant A as Auth API
    participant D as PostgreSQL
    U->>A: Login email/password
    A->>D: Find active user
    A->>A: Verify Argon2id hash
    A->>D: Create refresh session with token hash
    A-->>U: Access JWT + HttpOnly refresh cookie
    U->>A: Protected API with Bearer access JWT
    A->>D: Check current user status and role
    A-->>U: Authorized response
    U->>A: Refresh with cookie + CSRF protection
    A->>D: Lock session, verify hash/expiry/user, rotate atomically
    A-->>U: New access JWT + rotated cookie
    U->>A: Logout with cookie + CSRF protection
    A->>D: Revoke refresh session
    A-->>U: Clear refresh cookie
```

- BASELINE: access JWT 15m, refresh JWT 7d, hash stored server-side; revoke refresh sessions on lock/logout. JWT verify signature, expiry, issuer/audience and token type (PROPOSED concrete claims F09/F11). Account status/role checked server-side on protected requests, never trust FE. Logout clears FE token and query cache; already-issued access JWT may remain valid until expiry unless session revocation checked per request; propose check session status too for immediate logout, to review F09.
- B-CONFIRMED: access token in memory; bootstrap by refresh on reload. Cookie HttpOnly, SameSite=Lax, Secure on HTTPS, narrow path; explicit origin allowlist and credentials, validate Origin and CSRF token for cookie-authenticated mutations. Lax presumes same-site architecture; cross-site deployment must be reviewed, not loosen blindly.
- PROPOSED: path `/api/v1/auth` (covers refresh/logout), host-only cookie, set/clear with matching attributes; no Domain wildcard. No secret in VITE_* vars. For cookie-authenticated mutation, use synchronizer token tied to session or signed session-bound double-submit token. Provide protected bootstrap endpoint for CSRF token, no state change on GET, allow only trusted origin; include header e.g. `X-CSRF-Token`; also verify Origin for login/register when establishing sessions, handle missing Origin using agreed policy. OAuth callback uses state/nonce/PKCE rather than normal CSRF header. CORS is not authentication/CSRF defense by itself.
- PROPOSED concurrency: one refresh in flight per SPA; coordinate multi-tab refresh (or define server strategy); atomically consume old refresh session and issue successor. Detect reuse, revoke affected token family according to reviewed policy; avoid treating legitimate parallel retries as silently valid. A owns implementation; define exact family/expiry semantics, lost-response handling and cross-tab policy at F09/F11. No plaintext token in DB/log. Google-only user password_hash may be null.

### 7.2. Google Login and linking

```mermaid
sequenceDiagram
    participant U as Browser
    participant A as Auth API
    participant G as Google
    participant D as PostgreSQL
    U->>A: Start Google login
    A->>A: Generate state, nonce, PKCE challenge/verifier
    A-->>U: Redirect to Google
    U->>G: Consent / authentication
    G-->>U: Redirect to backend callback with code + state
    U->>A: Callback
    A->>A: Validate state, one-time request and expiry
    A->>G: Exchange code with verifier
    G-->>A: ID token
    A->>A: Verify signature, issuer, audience, expiry, nonce, email_verified
    A->>D: Lookup provider + subject
    alt Existing linked active account
        A->>D: Create refresh session
        A-->>U: Set cookie and redirect to FE
    else Email exists without link
        A-->>U: Require existing account login and explicit linking
    else New identity and unused verified email
        A->>D: Create CUSTOMER + OAuth link + session atomically
        A-->>U: Set cookie and redirect to FE
    end
    U->>A: Bootstrap CSRF and refresh session
    A-->>U: Access token in response, not URL
```

B-CONFIRMED: no auto-link based only on matching email; existing authenticated user explicitly links after ownership verification. PROPOSED: store short-lived state/nonce/verifier on server or secure integrity-protected session, consume once, restrict redirect target, never expose tokens in URL; enforce unique provider+subject and normalized email, verify target account active. Callback/redirect URI and linking UX need A review. F14 credentials absent: document placeholders and URI, no working OAuth claim.

### 7.3. Cross-cutting security & reliability

| Requirement | Design |
|---|---|
| NFR-02/03 | Authentication, role and owner checks; Zod backend; consistent 400/401/403/404/409; no stack/secret disclosure |
| NFR-09 | .env ignored; .env.example names only; do not log credentials, cookie, authorization, CSRF token; safe public repository |
| Abuse | PROPOSED basic rate limits login/refresh/hold/payment; decide thresholds F09/F11; no Redis requirement |
| Logging | PROPOSED request ID, route, latency, status, error code; do not log full bodies or PII by default |
| NFR-05 | Responsive UI, accessible seat status labels not color only, form feedback |
| NFR-07/08 | Reproducible npm lockfiles, README; pagination admin lists; index main lookups in F05; no unverified performance targets |
| Health | F12 `/health/live` and `/health/ready` (prefix decision F11); live process only; ready verifies DB; DB unavailable -> 503, no connection details |

## 8. Persistence and transaction policy

- PostgreSQL is the source of truth. UTC timestamps (`timestamptz` proposed for F05); report calendar timezone Asia/Ho_Chi_Minh. Price is integer VND; no float. Snapshot amount/capacity at hold.
- Booking invariants and transaction choreography in [booking-flow.md](booking-flow.md). One logical inventory row per (showtime, seat), one active hold per user/showtime, one successful payment per booking. Proposed partial unique indexes/custom constraints in F05; not migration SQL.
- PROPOSED MVP locking policy: serialize booking writes within one showtime by acquiring its row lock first; subsequent locks on existing booking rows in stable ID order, then inventory rows in stable seat-ID order. All hold/expiry/cancel/payment and A's conflicting showtime changes follow same order. No operation acquires a showtime after booking/seat locks. This intentionally trades per-showtime concurrency for simpler consistency and avoids lock inversion during multi-seat expiration; separate showtimes can proceed concurrently. F05/F06 review indexes and contention. Account status check can be repeated inside transaction; if user row locking for account suspension is chosen, use global order user (if required) -> showtime -> bookings -> seats, and never reverse. Account suspension policy for existing holds requires A review.
- Admin schedule conflicts: PROPOSED lock hall row when creating/updating showtime, check both preceding and following sessions including 15-minute gap. When touching existing showtime, lock hall(s) in stable order before showtime, never acquire hall after showtime. Recheck state and history under lock; don't reset inventory in use. F05 review hall/seat changes with A.
- Time sampled from DB/server after locks, not transaction-start timestamp for deadline decisions. Transactions short; no external calls under lock. Retry deadlock/serialization failure only bounded and safely idempotent; errors do not expose DB internals.

## 9. API surface (conceptual, not OpenAPI final)

| Area | Representative endpoints after `/api/v1` | Owner |
|---|---|---|
| Auth | /auth/register, /auth/login, /auth/refresh, /auth/logout, /auth/google, /auth/google/callback | A |
| Public catalog | GET /movies, /movies/:id, /showtimes, /showtimes/:id | A |
| Users/admin cinema | /me, /admin/users, /admin/movies, /admin/halls, /admin/showtimes | A |
| Booking | GET /showtimes/:id/seats; POST /bookings/hold; POST /bookings/:id/cancel | B |
| Payment | POST /bookings/:id/payments | B |
| History | GET /me/bookings, /me/bookings/:id | B |
| Reports | GET /admin/bookings, /admin/statistics/revenue, /admin/dashboard | B |
| Health | GET /health/live, /health/ready (prefix TBD) | B |

Auth endpoints have route-specific cookie/CSRF policy. Booking/Payment require CUSTOMER + owner; admin reads not equivalent to permission to cancel/pay. No separate confirm endpoint bypassing mock payment. Error envelope `{ "error": { "code": "...", "message": "..." } }`; exact codes, schemas, pagination, header vs body idempotency, CORS/CSRF endpoints and OpenAPI securitySchemes are F06/F11 decisions. See booking-flow for contract minimum.

## 10. F04 decisions and review status

| ID | B-CONFIRMED choice | A review |
|---|---|---|
| F04-A01 | Module-first controller/service/repository/route/validation | Pending |
| F04-A02 | Direct service/public interface | Pending |
| F04-A03 | Shared Prisma Client per process | Pending |
| F04-A04 | No Redis/queue | Pending |
| F04-B01 | Access token memory | Pending |
| F04-B02 | HttpOnly/Lax/Secure HTTPS/narrow Path | Pending |
| F04-B03 | Origin allowlist, credentials, Origin + CSRF token | Pending |
| F04-B04 | Explicit authenticated Google linking | Pending |
| F04-F01 | C4 context/container/component + sequences | Pending |
| F04-F02 | Mermaid Markdown | Pending |

Remaining 14 F04 decisions C/D/E are listed in booking-flow.md. No change to F01 decision IDs. Review items: transaction coordination and dependencies; cookie/CSRF bootstrap and refresh behavior; account lock/hold boundary; physical placement and indexes at F05; API semantics F06/F11; Node patch/package selection F09; OAuth config F14. F14 P1 is not a blocker of F04.

## 11. Handover and acceptance

| Requirement trace | Architecture evidence |
|---|---|
| FR-01–05, NFR-02/03/09 | Auth/security, users ownership, token and role flow |
| FR-06–10 | Catalog ownership, schedule/inventory creation, admin constraints |
| FR-11–17, NFR-01/04 | Booking module, transaction contract and companion booking flow |
| FR-18–19 | Read-only statistics/dashboard, SUCCESS-only, timezone |
| NFR-05–08 | Feature UI, maintenance, local setup, health, proposed indexes |

- [x] C4-style context, container, component, layer and auth sequences authored.
- [x] Module responsibilities, ownership, boundary and dependency documented.
- [x] Baseline and F04 choices reconciled; implementation details labeled.
- [ ] Member A reviews both documents, especially auth, showtime and shared inventory.
- [ ] A/B record accepted F04 additions (not overwrite F01 decisions); remaining detail tasks assigned.
- [ ] PR reviewed and merged per team workflow; update Issue F04 only after acceptance.

Suggested branch (when F02 is verified): `feature/F04-system-architecture` from develop; commit both docs; PR to develop. Do not run migration until F05/F06 review and F02 foundation. No repository changes were performed by creating this document.
