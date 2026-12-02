# CineFlow — Hướng dẫn chuẩn bị Google Login (`F14` / `FR-03`)

- **Task Phase 1:** `F14` — Chuẩn bị Google Login ([Issue #14](https://github.com/MinhVy0502/CineFlow/issues/14), `P1`)
- **Owner:** Member A (`MinhVy0502`) | **Reviewer:** Member B (`minhhuy5462`)
- **Ngày soạn:** `2026-12-02`
- **Trạng thái credentials:** **`Blocked` (thiếu Google OAuth Client ID / Client Secret thực tế)** theo ghi nhận `D09` tại [decisions.md](./decisions.md). Vì `F14` là hạng mục `P1` chuẩn bị cấu hình trước khi triển khai module `FR-03`, blocker này **không chặn** nghiệm thu Phase 1 (`P0`).
- **Tài liệu liên quan:** [decisions.md](./decisions.md) (`D03`, `D09`), [architecture.md](./architecture.md) (§7.2), [use-cases.md](./use-cases.md) (`UC-03`), [data-contract.md](./data-contract.md) (§3), [data-dictionary.md](./data-dictionary.md) (`users`, `oauth_accounts`, `refresh_sessions`).

---

## 1. Cấu hình trên Google Cloud Console (khi có credentials)

Tạo **OAuth 2.0 Client ID** loại **Web application** trong Google Cloud Console (Google Auth Platform / OAuth consent screen cấu hình scopes tối thiểu `openid`, `email`, `profile`):

| Mục cấu hình Google Cloud Console | Giá trị local chuẩn (`CineFlow`) | Ghi chú |
|---|---|---|
| **Application type** | `Web application` | Luồng server-side Authorization Code + PKCE |
| **Authorized JavaScript origins** | `http://localhost:5173` | Origin của Frontend React (`Vite`) — dùng nhất quán `localhost`, không trộn `127.0.0.1` |
| **Authorized redirect URIs** | `http://localhost:3000/api/v1/auth/google/callback` | Endpoint callback của Backend Express (`http://localhost:3000/api/v1`) |

> **Lưu ý:** Khi triển khai lên môi trường staging/production sau này mới bổ sung origin/callback HTTPS tương ứng; không đưa URL hoặc secret của môi trường khác vào repo public.

---

## 2. Biến môi trường Backend & Nguyên tắc bảo mật

Toàn bộ OAuth credentials chỉ đặt ở **`backend/.env`** (đã nằm trong `.gitignore`), **tuyệt đối không**:
- Commit giá trị `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` thật lên Git hoặc đưa vào ví dụ OpenAPI/tài liệu.
- Khai báo `GOOGLE_CLIENT_SECRET` hay bất kỳ secret nào với tiền tố `VITE_*` ở Frontend (`frontend/.env`).

### Tên biến môi trường Backend chuẩn (bổ sung vào `backend/.env` và `backend/.env.example` khi triển khai `FR-03`)

```env
# Google OAuth 2.0 (Authorization Code + PKCE — chỉ dùng phía Backend)
GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
GOOGLE_CLIENT_SECRET=<your-google-oauth-client-secret>
GOOGLE_REDIRECT_URI=http://localhost:3000/api/v1/auth/google/callback
```

### Biến môi trường Frontend (`frontend/.env`)

```env
# Frontend chỉ giữ URL công khai của Backend, không giữ OAuth Client Secret
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

Trên màn hình [LoginPage](../frontend/src/features/auth/AuthPages.tsx), nút **"Tiếp tục với Google"** chỉ thực hiện điều hướng trình duyệt sang `GET ${VITE_API_BASE_URL}/auth/google` (khi module Auth hoàn tất).

---

## 3. Luồng Authorization Code + PKCE & Xác minh Token (`D03`, `F04`)

1. **Khởi tạo (`GET /api/v1/auth/google`):**
   - Backend sinh `state` (ngẫu nhiên chống CSRF callback), `nonce` (chống replay `id_token`) và cặp PKCE (`code_verifier` / `code_challenge` phương thức `S256`).
   - Lưu tạm `(state, nonce, code_verifier)` với thời hạn ngắn (tiêu thụ đúng **1 lần**) tại server (hoặc cookie/store bảo vệ toàn vẹn gắn phiên).
   - Trả `302 Redirect` tới Google OAuth consent screen kèm `redirect_uri = GOOGLE_REDIRECT_URI`, `response_type = code`, `scope = openid email profile`, `code_challenge`, `code_challenge_method = S256`, `state`, `nonce`.
2. **Callback (`GET /api/v1/auth/google/callback`):**
   - Xác minh `state` khớp bản ghi ngắn hạn chưa hết hạn và xóa ngay sau khi dùng (one-time consume).
   - Backend gọi Google Token Endpoint đổi `code` + `code_verifier` + `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`.
   - Xác minh `id_token`: chữ ký JWKS từ Google, `iss` (`https://accounts.google.com` hoặc `accounts.google.com`), `aud` khớp `GOOGLE_CLIENT_ID`, `exp` còn hạn, `nonce` khớp giá trị đã tạo, và **bắt buộc `email_verified === true`**. Nếu thiếu hoặc false → từ chối (`403 EMAIL_NOT_VERIFIED`).
3. **Phát hành phiên sau xác minh:**
   - Tạo bản ghi `refresh_sessions` (lưu hash digest + `family_id`), đặt `HttpOnly` Refresh Cookie (`SameSite=Lax`, `Secure` trên HTTPS, `Path=/api/v1/auth`, TTL `7 ngày`) và `302 Redirect` về Frontend (`http://localhost:5173/login` hoặc callback handler).
   - **Không truyền Access Token hay Refresh Token qua query/hash URL.** Frontend hoàn tất nhận Access Token (`TTL 15 phút`, lưu trong memory) bằng `GET /api/v1/auth/csrf` và `POST /api/v1/auth/refresh` với `credentials: "include"`.

---

## 4. Quy tắc liên kết tài khoản & Bảo toàn dữ liệu (`D03`, `D06`, `F05`)

Áp dụng đúng thiết kế bảng `users`, `oauth_accounts` (`PK(provider, subject)`, `UNIQUE(user_id, provider)`) và `refresh_sessions`:

| Tình huống tra cứu từ Google (`provider = 'GOOGLE'`, `subject = sub`, `email` chuẩn hóa `trim/lowercase`) | Hành vi bắt buộc của Backend |
|---|---|
| **1. Đã tồn tại `(GOOGLE, sub)` trong `oauth_accounts`** | Khóa row `users` tương ứng, kiểm tra `status === 'ACTIVE'` (`403 ACCOUNT_INACTIVE` nếu `LOCKED`), tạo `refresh_sessions` và đăng nhập. |
| **2. Chưa có `(GOOGLE, sub)`, nhưng `email` đã tồn tại trong `users`** | **KHÔNG tự động gộp / tự liên kết tài khoản** chỉ vì trùng email (`D03` / `F04-B04`). Từ chối với **`409 OAUTH_LINK_REQUIRED`**, hướng dẫn người dùng đăng nhập bằng tài khoản hiện có trước rồi thực hiện liên kết tường minh sau khi xác minh quyền sở hữu. |
| **3. Chưa có `(GOOGLE, sub)` và `email` chưa tồn tại trong `users`** | Trong **cùng 1 PostgreSQL transaction**, tạo `users` (`role = 'CUSTOMER'`, `password_hash = NULL`, `full_name`, `avatar_url`), tạo `oauth_accounts` (`GOOGLE`, `sub`) và tạo `refresh_sessions`. |

> **Ràng buộc khóa & đăng nhập (`F05`):** User tạo từ Google (`password_hash IS NULL`) luôn phải có bản ghi `oauth_accounts` hợp lệ; nếu sau này bổ sung tính năng gỡ liên kết Google thì bắt buộc tài khoản phải còn ít nhất một phương thức đăng nhập hợp lệ (`password_hash IS NOT NULL` hoặc liên kết khác).

---

## 5. Checklist nghiệm thu `F14` & Chuyển tiếp sang `FR-03`

- [x] Xác định đầy đủ Google OAuth Client settings cho local (`http://localhost:5173`, `http://localhost:3000/api/v1/auth/google/callback`).
- [x] Chốt tên biến môi trường backend (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`), bảo đảm không đưa secret vào repo hoặc `VITE_*`.
- [x] Ghi rõ luồng PKCE, xác minh `email_verified`, cookie/CSRF và chính sách không tự gộp tài khoản trùng email.
- [x] Tạo issue backlog triển khai module sau Phase 1: [FR-03 — Issue #27](https://github.com/MinhVy0502/CineFlow/issues/27).
- [ ] Lấy và cấu hình OAuth Client ID/Secret thật trong `backend/.env` *(đang `Blocked` từ `D09` — thực hiện khi triển khai [Issue #27 (`FR-03`)](https://github.com/MinhVy0502/CineFlow/issues/27) ở giai đoạn sau Phase 1)*.
