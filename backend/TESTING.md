# F15 — Kiểm thử local với PostgreSQL 18

Chạy từ `D:\CineFlow\backend` (hoặc thư mục backend trên máy A), Node 24.11+ dòng 24. Vitest và Supertest đã khóa phiên bản trong package-lock từ F09; không cài thêm framework.

## Tạo DB một lần

Dùng pgAdmin/psql với tài khoản quản trị local. Không chạy trên database phát triển.

```sql
CREATE ROLE cineflow_test LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
\password cineflow_test
CREATE DATABASE cineflow_test OWNER cineflow_test;
\connect cineflow_test
CREATE EXTENSION IF NOT EXISTS btree_gist;
```

`\password`/`\connect` là lệnh psql; nếu dùng pgAdmin đặt mật khẩu role và mở query tool cho DB cineflow_test. Không ghi password thật vào tài liệu/SQL commit. Role chỉ sở hữu DB test; không cấp thêm quyền vào DB phát triển.

Copy `.env.test.example` sang `.env.test`, thay CHANGE_ME bằng password URL-encoded. `.env.test` bị gitignore, chỉ `.env.test.example` được commit. Máy B đã có DB/role và file local; không tạo lại hay đổi mật khẩu nếu đã tồn tại.

```powershell
npm ci
npm run db:generate
npm run test:db:migrate
npm test
npm run test:integration
npm run test:types
```

`npm run test:all` chạy cả unit/HTTP foundation và integration. Chạy `npm test` trực tiếp trong backend trên Windows, tránh đường dẫn drive khác hoa/thường với `npm --prefix`.

## Cách ly và an toàn dữ liệu

- Loader chỉ đọc `TEST_DATABASE_URL` từ environment hoặc `.env.test`; không fallback sang DATABASE_URL/.env. Thiếu/sai config thì fail, không skip.
- Guard bắt buộc localhost/127.0.0.1/::1, DB và role đều `cineflow_test`, không URL query/hash (ngăn host/database override). Trước import app/client, setup gán DATABASE_URL bằng URL test đã kiểm tra.
- Migration wrapper dùng guard tương tự rồi `prisma migrate deploy`; không migrate reset, không db push hoặc drop/truncate. `dotenv` trong prisma.config không ghi đè URL đã gán.
- Integration xác nhận current_database/current_user thực tế. UUID fixture ngẫu nhiên; cleanup chỉ ID vừa tạo, xóa sessions trước users, disconnect trong finally. Nếu process bị kill, dữ liệu fixture có thể còn nhưng không ảnh hưởng ID lần sau; không tự xóa dữ liệu chưa biết nguồn.
- File test chạy tuần tự để dễ quan sát; ca cạnh tranh dùng Promise.allSettled chủ động. Không chạy mutation test trực tiếp trên CineFlow/cineflow_dev.
- Integration hiện kiểm tra HTTP `/ping` thật, commit/rollback hai bảng thật, UNIQUE refresh parent dưới ghi đồng thời. **Chưa test Auth/Booking endpoints** vì chưa triển khai.
- `test:types` kiểm tra cả src/test/scripts/config; `npm run build` vẫn chỉ build src. `npm run lint` và `npm run format:check` áp dụng cả bộ test.

## Chứng minh không phải test luôn pass

Nếu DB test ngừng hoặc sai password thì integration phải fail ở kết nối/setup; không đổi sang mock. Với target sai tên/role, runner và migrate wrapper phải fail trước truy vấn. Không dừng dịch vụ PostgreSQL chung chỉ để thử negative case; dùng TEST_DATABASE_URL tạm trỏ cổng localhost đã kiểm tra không lắng nghe trong terminal riêng.

Các test rollback assert không còn bản ghi ở **cả hai bảng** sau exception; test concurrent successor đòi đúng một success, một P2002 và count=1. Xóa constraint hoặc bỏ transaction sẽ làm các assertion này fail.

## Kết quả kiểm chứng F15 trên máy B

Ngày 2026-12-03: migration khởi tạo áp dụng thành công trên DB riêng; 13 unit/foundation/guard tests và 4 integration tests đạt. Integration chạy lại vẫn đạt sau cleanup. `test:types`, lint, format và build đạt. Thử TEST_DATABASE_URL trỏ sai tên DB bị chặn trước kết nối; thử cổng localhost không lắng nghe làm integration exit nonzero vì lỗi kết nối (không skip). `.env.test` được gitignore. Đây là bằng chứng foundation F15, không phải nghiệm thu các API nghiệp vụ còn planned.

## Tài liệu công cụ

[Vitest setupFiles](https://main.vitest.dev/config/setupfiles) chạy setup trước từng file test; [fileParallelism](https://main.vitest.dev/config/fileparallelism) điều khiển chạy nhiều file. Migration dùng [Prisma 7 migrate deploy](https://www.prisma.io/docs/orm/v7/prisma-client/deployment/deploy-database-changes-with-prisma-migrate) để áp dụng lịch sử đã commit.
