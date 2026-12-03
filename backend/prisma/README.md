# F10 · PostgreSQL 18 local

Dùng Node 24.11+ (dòng 24) và PostgreSQL 18, chọn PostgreSQL Server, Command Line Tools và bộ extension có btree_gist trong trình cài. Trên Windows có thể mở SQL Shell (psql) hoặc pgAdmin. Kiểm tra kết nối bằng pg_isready -h localhost -p 5432 và kiểm tra phiên bản server bằng SELECT version().

## Tạo database phát triển

Trong psql với tài khoản quản trị local, chạy các dòng sau một lần nếu role/database chưa tồn tại. Lệnh mật khẩu sẽ hỏi tương tác.

```sql
CREATE ROLE cineflow LOGIN;
\password cineflow
CREATE DATABASE cineflow_dev OWNER cineflow;
```

Nếu database đã tồn tại, kiểm tra đúng chủ sở hữu và dùng một database mới riêng để nghiệm thu. Role triển khai cần quyền tạo bảng và extension btree_gist trong database đó (hoặc nhờ quản trị viên cài extension trước). Không cần cấp superuser cho ứng dụng.

Từ backend/, sao chép .env.example thành .env, thay CHANGE_ME trong DATABASE_URL bằng mật khẩu local đã URL-encode. File .env được gitignore. Kiểm tra host, cổng, database và schema đích trước khi chạy lệnh ghi.

## Khởi tạo và kiểm chứng

Chỉ áp dụng migration sau khi hai thành viên duyệt F06. Với database mới, chạy từ backend/:

```powershell
npm ci
npm run db:generate
npm run db:migrate
npm run db:seed
npm run db:seed
npx prisma migrate status
```

db:migrate dùng migrate deploy để áp dụng SQL đã review, không cần shadow database. migrate dev dành cho lần soạn migration mới và cần quyền tạo shadow database hoặc cấu hình riêng. Dùng npm run build để tạo client ESM và biên dịch. Lệnh npm run dev chỉ phục vụ API; seed là bước riêng.

Kiểm tra sau cả hai lần seed bằng cùng truy vấn. Trên DB mới có một suất mẫu, ba dòng inventory, bốn chỗ ngồi và giá mỗi dòng lần lượt 80.000, 110.000, 200.000 VND.

```sql
SELECT s.row_label, s.seat_number, s.seat_type, s.capacity, x.status,
       t.base_price * s.capacity + p.surcharge AS price_vnd
FROM showtime_seats x
JOIN seats s ON s.id = x.seat_id
JOIN showtimes t ON t.id = x.showtime_id
JOIN seat_type_surcharges p ON p.seat_type = s.seat_type
WHERE t.id = 'cf100000-0000-4000-8000-000000000003'
ORDER BY s.seat_number;
```

Các UUID mẫu cố định. Lần đầu seed dùng một transaction, kiểm tra phòng và lịch, rồi đặt suất vào tuần kế tiếp. Chạy lại giữ nguyên lịch, phụ phí hiện có và trạng thái HELD/BOOKED. Migration có CHECK, hai partial unique index cho booking/payment và exclusion constraint ngăn mọi ghế chồng vị trí kể cả INACTIVE. Các writer nghiệp vụ tương lai phải giữ thứ tự khóa F04, kiểm tra biên phòng/lịch, tổng capacity ≤ 8, deadline sau khi khóa và chuyển trạng thái đồng bộ với item/payment theo F05.
