# CineFlow

Website đặt vé xem phim cho một rạp nhiều phòng chiếu (đề tài thực tập **Booking CI/CD** — Nhóm 4).

- **Repository:** https://github.com/MinhVy0502/CineFlow
- **Lịch Phase 1 (3 ngày):** `30/11/2026` – `02/12/2026`
- **Phạm vi hiện tại:** Thiết kế nền tảng và bộ khung website chạy local trên máy hai thành viên *(chưa triển khai CI/CD, Docker, hosting hay thanh toán thật trong Phase 1)*.

---

## Thành viên & Phân công

| Thành viên | GitHub | Phụ trách chính |
|---|---|---|
| **Member A** | [`MinhVy0502`](https://github.com/MinhVy0502) | Điều phối repo/board, Frontend foundation, Giao diện chung; Module **Identity & Cinema** (`Auth`, `Google Login`, `Users`, `Movies`, `Halls`, `Seats`, `Showtimes`) |
| **Member B** | [`minhhuy5462`](https://github.com/minhhuy5462) | Kiến trúc, ERD, Backend foundation, PostgreSQL/Prisma, Health Check; Module **Booking & Transactions** (`Seat Availability`, `Hold 5 phút`, `Mock Payment`, `Tickets`, `Statistics/Dashboard`) |

---

## Công nghệ & Yêu cầu môi trường đã chốt

- **Runtime & Package Manager:** `Node.js >= 24.11.0 < 25` (`npm`, sử dụng `package-lock.json` độc lập cho `frontend/` và `backend/`).
- **Database:** `PostgreSQL 18` + `Prisma 7` (ESM `"type": "module"`, `@prisma/adapter-pg`, `pg`).
- **Frontend:** `React` + `TypeScript` + `Vite` + `Tailwind CSS` + `shadcn/ui` + `React Router` + `TanStack Query` + `Zod`.
- **Backend:** `Node.js` + `Express` + `TypeScript` (ESM) + `Zod` + `Argon2id` + `Vitest` + `Supertest`.
- **Giao diện:** Customer sử dụng theme **Dark Cinematic**; Admin sử dụng theme **Light**.
- **API & Auth:** REST (`/api/v1`), OpenAPI/Swagger, JWT Access Token (`15m`) + Refresh Token Rotation (`7d`, `HttpOnly` cookie), Google Login (Authorization Code + PKCE).

---

## Cấu trúc dự án

```text
CineFlow/
├── frontend/          # React + TypeScript + Vite (khởi tạo ở F07)
├── backend/           # Express + TypeScript + Prisma 7 (khởi tạo ở F09–F10)
├── docs/              # Tài liệu thiết kế, quyết định, ERD, OpenAPI
│   ├── decisions.md   # Decision log F01 (D01–D09)
│   ├── f01-member-b-confirmation.md
│   └── f01-member-a-response.md
├── .gitignore
└── README.md
```

---

## Quy trình Git & Quy ước làm việc

- **Nhánh chính:**
  - `main`: Phiên bản ổn định đã được review.
  - `develop`: Nhánh tích hợp chung.
  - `feature/*`: Nhánh làm việc cho từng task (tách từ `develop`, mở Pull Request vào `develop` để người còn lại review).
- **Quy ước commit:** **Toàn bộ nội dung commit message viết bằng tiếng Việt**, rõ ràng theo từng công việc (ví dụ: `khoi tao: tạo tài liệu nền và cấu trúc repo cho F02`).
- **Quy tắc an toàn:**
  - Không `force-push` lên `main` hoặc `develop`.
  - Không commit `.env`, mật khẩu DB, token, khóa bí mật (chỉ commit `.env.example`).
  - Không sửa lại migration đã merge; luôn tạo migration mới nếu thay đổi schema sau review.
  - Thống nhất trước khi chỉnh sửa file dùng chung (`prisma/schema.prisma`, `docs/openapi.yaml`, `README.md`, router chung).

---

## Hướng dẫn cài đặt local

> *Chi tiết lệnh `npm ci`, biến môi trường, chạy migration/seed, dev server và test sẽ được cập nhật đầy đủ sau khi khởi tạo `frontend/` (`F07`), `backend/` (`F09`–`F10`) và nghiệm thu `F16`–`F17`.*

1. Clone repository và chuyển sang nhánh `develop`:
   ```bash
   git clone https://github.com/MinhVy0502/CineFlow.git
   cd CineFlow
   git switch develop
   ```
2. Tạo nhánh feature từ `develop` trước khi làm task mới:
   ```bash
   git switch -c feature/<ten-task>
   ```
