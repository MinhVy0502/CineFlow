# CineFlow Frontend (`F07` / `F08` / `F13`)

Ứng dụng React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + shadcn/ui + React Router + TanStack Query + Zod.

## Cài đặt & chạy local

- Yêu cầu `Node.js >= 24.11.0 < 25` và chạy cùng Backend tại `http://localhost:3000`.
- Sao chép `.env.example` thành `.env` nếu cần chỉnh URL Backend công khai (tuyệt đối không lưu secret vào biến `VITE_*`):
  ```env
  VITE_API_BASE_URL=http://localhost:3000/api/v1
  ```
- Chạy từ thư mục `frontend/`:
  ```powershell
  npm ci
  npm run dev
  ```
- Mở trình duyệt tại `http://localhost:5173`.
- Kiểm tra kết nối trực tiếp Backend & PostgreSQL (`F13` / `F12`): mở `http://localhost:5173/system/health` hoặc `http://localhost:5173/admin` (gọi `GET /api/v1/health/ready` và `GET /api/v1/health/live` qua `src/lib/api-client.ts` với `credentials: "include"`).

## Kiểm tra mã nguồn

```powershell
npm run format:check
npm run lint
npm run build
```
