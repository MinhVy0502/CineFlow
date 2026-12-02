# CineFlow Backend · F09

Kiểm thử F15: xem [TESTING.md](TESTING.md) để tạo PostgreSQL test DB riêng và chạy Vitest + Supertest. Test plan P0 nằm ở [docs/test-plan.md](../docs/test-plan.md).

Dùng Node >= 24.11.0 và < 25. Trong thư mục `backend/`, chạy `npm ci`, sao chép `.env.example` thành `.env` nếu cần đổi cấu hình, rồi chạy `npm run dev`. Kiểm tra `GET http://localhost:3000/api/v1/ping` trả `{"message":"pong"}`. Origin frontend mặc định là `http://localhost:5173`.

Chạy `npm test`, `npm run lint`, `npm run format:check` và `npm run build`. Dùng `npm start` để chạy bản build. Lỗi API có dạng `{"error":{"code":"…","message":"…"}}`.

Các module nghiệp vụ đặt trong `src/modules/`. F09 chọn package `argon2` cho Argon2id; phiên bản cụ thể nằm trong lockfile. F10 bổ sung Prisma/PostgreSQL, F12 bổ sung health probes. Khi triển khai mutation dùng refresh cookie, module Auth cần kiểm tra Origin và CSRF token theo F04 ngoài cấu hình CORS ở đây.
