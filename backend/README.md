# CineFlow Backend · F09

Kiểm thử F15: xem [TESTING.md](TESTING.md) để tạo PostgreSQL test DB riêng và chạy Vitest + Supertest. Test plan P0 nằm ở [docs/test-plan.md](../docs/test-plan.md).

Dùng Node >= 24.11.0 và < 25. Trong thư mục `backend/`, chạy `npm ci`, sao chép `.env.example` thành `.env`, điền `DATABASE_URL` theo [hướng dẫn DB local](prisma/README.md), chạy `npm run db:generate`, rồi `npm run dev`. Kiểm tra `GET http://localhost:3000/api/v1/ping` trả `{"message":"pong"}`. Origin frontend mặc định là `http://localhost:5173`.

Chạy `npm test`, `npm run lint`, `npm run format:check` và `npm run build`. Dùng `npm start` để chạy bản build. Lỗi API có dạng `{"error":{"code":"…","message":"…"}}`.

Các module nghiệp vụ đặt trong `src/modules/`. F09 chọn package `argon2` cho Argon2id; phiên bản cụ thể nằm trong lockfile. F10 bổ sung Prisma/PostgreSQL, F12 bổ sung health probes. Khi triển khai mutation dùng refresh cookie, module Auth cần kiểm tra Origin và CSRF token theo F04 ngoài cấu hình CORS ở đây.

## F12 · Health endpoints

Hai endpoint công khai, không cần token, trả `Cache-Control: no-store`:

| Endpoint                   | Kết quả                                                                                               |
| -------------------------- | ----------------------------------------------------------------------------------------------------- |
| `GET /api/v1/health/live`  | `200 {"status":"ok"}` khi API hoạt động, không gọi DB                                                 |
| `GET /api/v1/health/ready` | Chạy `SELECT 1` qua Prisma Client dùng chung; thành công trả `200 {"status":"ready","database":"up"}` |
| Readiness khi DB lỗi       | `503 {"error":{"code":"SERVICE_UNAVAILABLE","message":"Cơ sở dữ liệu chưa sẵn sàng."}}`               |

Zod kiểm tra `DATABASE_URL` lúc khởi động: bắt buộc URL `postgresql://` hoặc `postgres://` có host và tên database. Cấu hình sai chỉ báo tên biến, không ghi giá trị. URL hợp lệ nhưng DB không kết nối được vẫn cho phép API khởi động để liveness trả 200 và readiness trả 503. Không đưa lỗi driver, connection string hay stack trace vào response/log của probe.

Pool PostgreSQL dùng chung giới hạn chờ kết nối/lấy client là 2 giây và chờ response truy vấn là 2 giây (có thể cộng dồn khoảng 4 giây). Đây là timeout phía client, không thay thế statement timeout phía PostgreSQL; các module tương lai có truy vấn dài cần rà soát lại giới hạn này. Mỗi request readiness truy vấn lại DB, không giữ kết quả thành công cũ. Probe kiểm tra kết nối/query, không xác nhận migration hoặc dữ liệu seed.

Chạy các lệnh sau từ `backend/` khi API đang chạy:

```powershell
curl.exe -i http://localhost:3000/api/v1/health/live
curl.exe -i http://localhost:3000/api/v1/health/ready
```

Để thử mất kết nối mà không dừng PostgreSQL đang được ứng dụng khác dùng, mở terminal riêng, đặt `DATABASE_URL` tạm thời tới một cổng localhost đã xác nhận không có PostgreSQL lắng nghe, rồi chạy API ở `PORT` khác. Không sửa `.env`; biến môi trường terminal được ưu tiên hơn file `.env`. Kiểm tra live = 200 và ready = 503; dừng API thử nghiệm và xóa các biến tạm sau khi xong. Khởi động lại với DB thật để xác nhận ready = 200.

`npm test` kiểm tra liveness độc lập DB, readiness thành công/lỗi/phục hồi, không cache kết quả, lỗi không lộ thông tin và validation cấu hình. Các test này mock DB nên không cần mật khẩu; vẫn cần generate Prisma Client trước khi chạy trên máy mới. Chạy `npm test` ngay trong thư mục `backend/` trên Windows.
