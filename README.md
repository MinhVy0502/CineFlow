# CineFlow

Website đặt vé xem phim cho một rạp nhiều phòng chiếu — Nhóm 4, đề tài Booking CI/CD.

- [Repository](https://github.com/MinhVy0502/CineFlow) · [Bảng công việc](https://github.com/users/MinhVy0502/projects/2)
- Nhánh tích hợp: `develop`. Hai ứng dụng npm độc lập tại `frontend/` và `backend/`.
- Phase 1 xây dựng thiết kế và nền tảng chạy local; chưa triển khai CI/CD, Docker, hosting hoặc thanh toán thật.

## Trạng thái hiện tại

Đã có giao diện Customer/Admin, Express API nền tảng, PostgreSQL/Prisma migration và seed, health endpoints, màn hình kiểm tra kết nối thật và bộ kiểm thử Vitest + Supertest.

**Auth, Google Login, quản lý phim/suất và Booking/Payment vẫn là nghiệp vụ planned.** Các trang nghiệp vụ và route guard frontend còn là placeholder; truy cập trang Admin không chứng minh đã có phân quyền. Seed chưa tạo tài khoản đăng nhập ADMIN. Không coi test nền tảng thành nghiệm thu nghiệp vụ đặt vé.

OpenAPI phía Member B còn cần hoàn thiện DTO Booking/Payment/Tickets/Reports. Bằng chứng clone sạch trên hai máy của F16 sẽ được bổ sung sau; chưa kết luận nghiệm thu toàn bộ Phase 1 chỉ từ trạng thái issue đã đóng.

## Thành viên

| Thành viên | GitHub | Phụ trách |
| --- | --- | --- |
| Member A | [MinhVy0502](https://github.com/MinhVy0502) | Identity & Cinema: Auth, Users, Movies, Halls, Seats, Showtimes; frontend foundation |
| Member B | [minhhuy5462](https://github.com/minhhuy5462) | Booking & Transactions: availability, hold, payment, tickets, statistics/dashboard; backend/DB foundation |

## Phiên bản và yêu cầu môi trường

| Công cụ | Phiên bản / yêu cầu |
| --- | --- |
| Node.js | `>=24.11.0 <25`; đã kiểm thử trên B `24.11.0`, A `24.20.0` theo review PR |
| npm | Dùng npm đi kèm Node 24; máy B `11.6.1`. Cài bằng `npm ci` với hai `package-lock.json` đã commit |
| PostgreSQL | Dòng `18`, cần extension `btree_gist` cho constraint chống ghế chồng vị trí |
| Prisma | `7.10.1` trong lockfile, ESM + `@prisma/adapter-pg` + `pg` |
| Frontend | React 19, TypeScript, Vite 8, Tailwind v4, shadcn/ui, React Router, TanStack Query, Zod |
| Backend | Express 5, TypeScript ESM, Zod, Argon2, Vitest, Supertest |

Kiểm tra bằng `node --version`, `npm --version`, `psql --version`. Nếu `psql` chưa nằm trong PATH, dùng SQL Shell hoặc pgAdmin đi kèm PostgreSQL. Lệnh `SELECT version();` trong DB xác nhận phiên bản server thực tế.

## 1. Clone và cài dependencies

Các ví dụ dưới đây dùng PowerShell. Với repo đã có, không clone đè hoặc ghi đè file `.env` hiện tại.

```powershell
git clone --branch develop https://github.com/MinhVy0502/CineFlow.git
cd CineFlow
cd backend
npm ci
cd ../frontend
npm ci
cd ..
```

Không chạy `npm install` ở root: root không phải npm workspace. Không nâng Prisma/Node major chỉ vì CLI hiện thông báo phiên bản mới.

## 2. Tạo PostgreSQL database local

Ví dụ chuẩn cho máy mới dùng database `cineflow_dev` và role `cineflow`. Trong **psql** với tài khoản quản trị local, chạy một lần:

```sql
CREATE ROLE cineflow LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
\password cineflow
CREATE DATABASE cineflow_dev OWNER cineflow;
\connect cineflow_dev
CREATE EXTENSION IF NOT EXISTS btree_gist;
```

`\password` hỏi mật khẩu tương tác; `\connect` chọn DB. Đây là lệnh psql, không phải PowerShell. Trong pgAdmin, tạo role/database bằng giao diện và mở Query Tool trên `cineflow_dev` để tạo extension. Nếu role/database đã tồn tại, kiểm tra owner và tái sử dụng, không drop dữ liệu.

Máy B hiện dùng database tên **`CineFlow`** và tài khoản local `postgres`; không cần đổi tên hoặc tạo lại. `DATABASE_URL` phải khớp đúng tên database và role của từng máy. Xem thêm [hướng dẫn DB local](backend/prisma/README.md).

## 3. Cấu hình môi trường

Trong root repo, chỉ tạo file khi chưa có:

```powershell
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
```

Sửa `backend/.env` bằng editor:

```dotenv
PORT=3000
FRONTEND_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://cineflow:CHANGE_ME@localhost:5432/cineflow_dev
```

Thay `CHANGE_ME` bằng mật khẩu local đã URL-encode nếu chứa ký tự đặc biệt như `@`, `#`, `%`, `/`. Với DB `CineFlow`, sửa phần role/database tương ứng; không đưa connection string thật lên GitHub.

`frontend/.env` chỉ chứa URL công khai:

```dotenv
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

| Biến | Nơi dùng | Quy tắc |
| --- | --- | --- |
| `PORT` | Backend | Mặc định 3000, số nguyên 1–65535 |
| `FRONTEND_ORIGIN` | Backend | Origin HTTP(S) chính xác, không path hoặc dấu `/` cuối; CORS cho phép credentials |
| `DATABASE_URL` | Backend | Bắt buộc URL PostgreSQL có host/database; lỗi cấu hình chỉ nêu tên biến |
| `VITE_API_BASE_URL` | Frontend | Bao gồm `/api/v1`; khởi động lại Vite hoặc build lại sau khi đổi |
| `TEST_DATABASE_URL` | `backend/.env.test` | Chỉ DB/role `cineflow_test` local; xem phần kiểm thử |

Dùng nhất quán `localhost`, không trộn với `127.0.0.1` ở FE/BE. Không đặt mật khẩu/token trong `VITE_*`: các giá trị này có thể xuất hiện trong bundle frontend. `.env` và `.env.test` được gitignore; chỉ commit file mẫu. Biến môi trường đã có trong terminal có thể ghi đè giá trị từ `.env`.

Google OAuth credentials chưa cần cho nền tảng hiện tại. Cấu hình tương lai và blocker nằm trong [Google OAuth setup](docs/google-oauth-setup.md), [FR-03 #27](https://github.com/MinhVy0502/CineFlow/issues/27).

## 4. Generate, migrate và seed

Sau khi xác nhận URL trỏ đúng DB phát triển, chạy từ `backend/`:

```powershell
npm run db:generate
npm run db:migrate
npm run db:seed
npm run db:seed
npx prisma migrate status
```

- `db:generate`: sinh Prisma Client ESM (không commit client đã sinh).
- `db:migrate`: `prisma migrate deploy`, áp dụng migration đã review; không cần shadow database.
- `db:seed`: dữ liệu mẫu idempotent. Chạy lần hai không nhân bản hoặc đặt lại inventory/lịch cũ.
- Không dùng `migrate reset`/`db push` để chữa lỗi trên database có dữ liệu; không sửa migration đã merge.

Trên DB mới, seed tạo 1 phim, 1 phòng, 3 ghế STANDARD/VIP/COUPLE, 3 cấu hình phụ phí, 1 suất và 3 dòng `showtime_seats` AVAILABLE. COUPLE chiếm 2 chỗ: tổng 4 chỗ; giá với base 80.000 lần lượt là **80.000 / 110.000 / 200.000 VND**. Suất mẫu được tạo vào tuần kế tiếp ở lần seed đầu; chạy lại không dời suất đã cũ. Seed hiện không tạo ADMIN, bổ sung ở module Auth theo SRS 5.1.

Truy vấn kiểm chứng inventory nằm trong [backend/prisma/README.md](backend/prisma/README.md).

## 5. Chạy ứng dụng

Mở hai terminal riêng từ root repo.

**Terminal Backend:**

```powershell
cd backend
npm run dev
```

**Terminal Frontend:**

```powershell
cd frontend
npm run dev -- --port 5173 --strictPort
```

Mở [Frontend](http://localhost:5173), [màn hình health](http://localhost:5173/system/health) hoặc widget health ở [Admin](http://localhost:5173/admin). Các trang nghiệp vụ còn placeholder được ghi rõ trên giao diện.

Kiểm tra API trong terminal thứ ba:

```powershell
curl.exe -i http://localhost:3000/api/v1/ping
curl.exe -i http://localhost:3000/api/v1/health/live
curl.exe -i http://localhost:3000/api/v1/health/ready
```

| Endpoint đã triển khai | Kết quả |
| --- | --- |
| `GET /api/v1/ping` | `200 {"message":"pong"}` |
| `GET /api/v1/health/live` | `200 {"status":"ok"}`, không gọi DB |
| `GET /api/v1/health/ready` | `SELECT 1` qua Prisma; `200 {"status":"ready","database":"up"}` khi DB sẵn sàng |
| Readiness khi mất DB | `503 {"error":{"code":"SERVICE_UNAVAILABLE","message":"Cơ sở dữ liệu chưa sẵn sàng."}}` |

Health trả `Cache-Control: no-store`. URL hợp lệ nhưng DB mất kết nối vẫn cho backend khởi động; live vẫn 200, ready 503. Probe không xác nhận schema đã migrate hoặc seed đã đủ. Pool hiện giới hạn chờ kết nối và query mỗi loại 2 giây; sẽ rà soát lại khi triển khai transaction chờ row lock.

## 6. Build và chạy bản build

Trong `backend/`:

```powershell
npm run build
npm start
```

`prebuild` tự generate Prisma Client. `npm start` đọc `.env` và chạy `dist/server.js`.

Trong `frontend/`:

```powershell
npm run build
npm run preview -- --port 5173 --strictPort
```

Dừng Vite dev trước khi preview trên cùng cổng. Giữ cổng 5173 để khớp CORS mặc định; `vite preview` dùng để kiểm tra local, không phải cấu hình hosting production.

## 7. Kiểm thử và chất lượng mã

Trong `backend/`:

```powershell
npm run db:generate
npm test
npm run test:types
npm run lint
npm run format:check
npm run build
```

`npm test` chạy unit/HTTP foundation và guard, không cần DB thật. Trên Windows hãy chạy ngay trong thư mục `backend/`, dùng nhất quán ký tự hoa/thường ổ đĩa để tránh lỗi resolve của Vitest khi dùng `npm --prefix`.

Integration test dùng PostgreSQL **riêng**, không dùng DB phát triển. Tạo role/database `cineflow_test` và extension theo [TESTING.md](backend/TESTING.md), rồi từ `backend/`:

```powershell
if (!(Test-Path .env.test)) { Copy-Item .env.test.example .env.test }
# Điền mật khẩu role cineflow_test vào .env.test trước khi chạy tiếp.
npm run test:db:migrate
npm run test:integration
# Hoặc chạy tất cả:
npm run test:all
```

Guard chỉ chấp nhận role/database `cineflow_test` ở local, không URL query/hash và không fallback sang `.env`. Test tạo UUID riêng, dọn đúng dữ liệu đã tạo, không truncate/reset DB. Bộ integration hiện kiểm tra HTTP app thật, commit/rollback nhiều bảng và unique refresh successor dưới ghi đồng thời; chưa chứng minh Auth/Booking endpoint hoạt động.

Trong `frontend/`:

```powershell
npm run format:check
npm run lint
npm run build
```

Frontend chưa có script `npm test`. Smoke test `/system/health`: DB hoạt động → ready/up; DB không truy cập được → SERVICE_UNAVAILABLE; Backend không truy cập được → NETWORK_ERROR; nút **Kiểm tra lại** gửi request mới. Có thể dùng backend thử nghiệm với cổng/DB URL tạm thay vì dừng dịch vụ DB chung; không ghi đè `.env` hiện tại.

Test plan P0 chi tiết: [docs/test-plan.md](docs/test-plan.md). Kết quả test nền tảng không thay thế kiểm thử end-to-end nghiệp vụ planned.

## API docs và hợp đồng

Đặc tả gốc: [docs/openapi.yaml](docs/openapi.yaml), OpenAPI 3.0.3, base URL `http://localhost:3000/api/v1`. Có thể mở file bằng viewer OpenAPI/Swagger của editor; repo hiện **chưa phục vụ `/api-docs`**. Kiểm tra `x-status`: chỉ ping và health đã implemented, endpoint nghiệp vụ là planned. Các schema placeholder phía B cần hoàn thiện trước triển khai.

Lỗi API dùng `{ "error": { "code": "...", "message": "..." } }`. DTO, cookie/CSRF, quyền và locking theo [Data Contract](docs/data-contract.md). Access 15 phút, refresh 7 ngày là hợp đồng thiết kế, chưa phải tính năng login đang chạy. A đã xác nhận A15-01–06 và cancel lặp tại [comment F15](https://github.com/MinhVy0502/CineFlow/issues/15#issuecomment-7369084143); ưu tiên bằng chứng này so với dòng “chờ A” còn lưu trong bản tài liệu trước đó.

## Danh mục tài liệu

| Nhóm | Tài liệu |
| --- | --- |
| F01 — Quyết định | [Decision log](docs/decisions.md), [Member B xác nhận](docs/f01-member-b-confirmation.md), [Member A phản hồi](docs/f01-member-a-response.md) |
| F03 — UX/Use cases | [Use cases & sitemap](docs/use-cases.md), [UI conventions](docs/ui-conventions.md) |
| F04 — Kiến trúc | [Architecture](docs/architecture.md), [Booking flow](docs/booking-flow.md) |
| F05/F06 — DB/Contract | [ERD](docs/erd.md), [Data Dictionary](docs/data-dictionary.md), [Data Contract](docs/data-contract.md) |
| F09/F10 — Backend/DB | [Backend README](backend/README.md), [PostgreSQL setup](backend/prisma/README.md), [Prisma schema](backend/prisma/schema.prisma), [Migrations](backend/prisma/migrations) |
| F11 — API | [OpenAPI](docs/openapi.yaml) |
| F13 — Frontend/Health | [Frontend README](frontend/README.md) |
| F14 — Google Login | [OAuth setup](docs/google-oauth-setup.md) |
| F15 — Kiểm thử | [Auth/Transaction review](docs/auth-transaction-review.md), [P0 test plan](docs/test-plan.md), [Testing local](backend/TESTING.md) |

## Troubleshooting

| Triệu chứng | Kiểm tra / xử lý |
| --- | --- |
| `Cấu hình không hợp lệ: DATABASE_URL` | Điền URL PostgreSQL có host và tên DB; chạy backend từ đúng thư mục để đọc `.env`. Không dán URL chứa password vào issue. |
| `password authentication failed` / DB không tồn tại | Kiểm tra đúng role, password URL-encoded, cổng và tên DB (`CineFlow` khác `cineflow_dev`); thử đăng nhập bằng psql/pgAdmin. |
| `ECONNREFUSED` / health ready 503 | Kiểm tra dịch vụ PostgreSQL và cổng 5432, biến môi trường terminal; live 200 chỉ chứng minh process còn chạy. |
| Thiếu `btree_gist` / quyền tạo extension | Quản trị viên tạo extension trong đúng DB đích; role ứng dụng không cần superuser. |
| Thiếu bảng / migration lỗi | Chạy `npx prisma migrate status`, kiểm tra DB đích rồi `npm run db:migrate`. Không reset DB hoặc sửa SQL lịch sử để bỏ qua lỗi. |
| Không tìm thấy generated Prisma client | Chạy `npm ci` rồi `npm run db:generate` trong backend; dùng đúng Node 24. |
| Seed cũ, không tạo suất mới | Seed cố ý giữ lịch và inventory đã có. Dùng DB phát triển mới cho nghiệm thu sạch; không tự sửa lịch/ghế đã phát sinh giao dịch. |
| Browser báo CORS / NETWORK_ERROR | BE phải đang chạy; VITE_API_BASE_URL có `/api/v1`; FRONTEND_ORIGIN khớp origin thực, không wildcard; không trộn localhost/127.0.0.1. Khởi động lại sau đổi env. |
| Cổng 3000/5173 đã dùng | Dừng process do bạn mở hoặc đổi cấu hình đồng bộ cả FE/BE. `--strictPort` giúp tránh Vite tự chuyển sang cổng không nằm trong allowlist. |
| Test integration báo TEST_DATABASE_URL | Tạo `.env.test` và role/DB riêng đúng tên theo TESTING.md; không dùng URL DB phát triển hoặc thêm query/hash. |
| `/auth/*`, `/movies`, `/bookings/*`, `/api-docs` trả 404 | Các endpoint nghiệp vụ/Swagger UI chưa triển khai; kiểm tra x-status trong OpenAPI, không coi giao diện placeholder là API đã có. |
| Login ADMIN không hoạt động | Seed hiện không có ADMIN; triển khai seed ADMIN trong module Auth sau Phase 1, không hard-code mật khẩu vào repo. |
| Frontend build cảnh báo chunk >500 kB | Đây là cảnh báo kích thước bundle hiện có; build vẫn thành công. Code splitting là việc tối ưu tiếp theo. |

## Quy trình Git và bàn giao

`main` dành cho bản ổn định, `develop` tích hợp, `feature/*` làm từng task. Hai thành viên review chéo trước merge; commit message bằng tiếng Việt. Không force-push lên main/develop, không commit secrets hoặc sửa migration đã merge.

Cập nhật local khi working tree không có thay đổi cần giữ:

```powershell
git fetch origin
git switch develop
git merge --ff-only origin/develop
git switch -c feature/<ten-task>
```

Mỗi task Done phải có PR/review hoặc bằng chứng tương ứng; Blocked ghi rõ lý do. F16 cần bổ sung screenshot/log clone sạch trên cả hai máy, gồm commit, phiên bản công cụ, migrate/seed, build/test và health UI. Che secrets trước khi đăng. Theo dõi [F17](https://github.com/MinhVy0502/CineFlow/issues/17) và [F16](https://github.com/MinhVy0502/CineFlow/issues/16); chưa coi README hoàn thiện là tự động nghiệm thu toàn bộ Phase 1.
