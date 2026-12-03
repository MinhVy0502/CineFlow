import { useState } from 'react'
import { Crown, Heart, Plus, Search } from 'lucide-react'
import { PageStateNotice } from '@/components/PageStateNotice'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export function AdminMoviesPage() {
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  return (
    <div className="space-y-4">
      <PageStateNotice
        ownerLabel="FR-07 • Member A"
        description="Quản lý Phim /admin/movies (placeholder F08 — sẽ nối GET/POST/PATCH/DELETE /api/v1/admin/movies)."
      />

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3 sm:flex-row">
          <div>
            <CardTitle className="text-base">Danh sách phim</CardTitle>
            <CardDescription>
              Validate tên, thời lượng &gt; 0 và trạng thái; không xóa phá lịch sử suất chiếu.
            </CardDescription>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() =>
              setNotice('Placeholder F08: Form thêm phim sẽ kết nối POST /api/v1/admin/movies.')
            }
            className="gap-1.5 text-xs"
          >
            <Plus className="size-3.5" />
            <span>Thêm phim mới</span>
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Tìm kiếm phim trong Admin"
              placeholder="Tìm tên phim..."
              className="pl-9 text-xs"
            />
          </div>

          {notice && (
            <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
              {notice}
            </p>
          )}

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên phim</TableHead>
                <TableHead className="text-right">Thời lượng</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">Hành Trình Vô Tận (Mẫu UI)</TableCell>
                <TableCell className="text-right font-mono text-xs">145 phút</TableCell>
                <TableCell>
                  <Badge variant="secondary">Placeholder</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm" className="text-xs" disabled>
                    Sửa / Ngừng
                  </Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

export function AdminHallsPage() {
  return (
    <div className="space-y-4">
      <PageStateNotice
        ownerLabel="FR-08 • Member A"
        description="Quản lý Phòng & Sơ đồ ghế /admin/halls (placeholder F08 — hỗ trợ 3 loại ghế STANDARD, VIP, COUPLE capacity=2)."
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Danh sách phòng chiếu</CardTitle>
              <CardDescription>Một rạp, nhiều phòng chiếu</CardDescription>
            </div>
            <Button size="sm" variant="outline" className="text-xs" disabled>
              + Thêm phòng
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên phòng</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">Phòng chiếu 3 (Mẫu UI)</TableCell>
                  <TableCell>
                    <Badge variant="secondary">Placeholder</Badge>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Trình cấu hình Sơ đồ ghế (thuộc Phòng)</CardTitle>
            <CardDescription>
              Định danh (row_label, seat_number) duy nhất trong phòng; COUPLE = 1 dòng capacity 2.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2 rounded-lg border border-border bg-muted/40 p-4">
              <Badge variant="outline" className="font-mono">
                A1 • STANDARD (1 chỗ)
              </Badge>
              <Badge className="gap-1 bg-amber-500 text-white">
                <Crown className="size-3" />
                D4 • VIP (1 chỗ)
              </Badge>
              <Badge variant="secondary" className="gap-1 font-mono">
                <Heart className="size-3 text-rose-600" />
                J1-J2 • COUPLE (2 chỗ)
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Lưu ý D02: phụ phí từng loại ghế (`seat_type_surcharges`) dùng dữ liệu seed mặc định ở
              MVP, không chỉnh sửa qua màn hình Admin.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function AdminShowtimesPage() {
  return (
    <div className="space-y-4">
      <PageStateNotice
        ownerLabel="FR-09 • Member A"
        description="Quản lý Suất chiếu & Giá /admin/showtimes (placeholder F08 — kiểm tra nghỉ ≥ 15 phút và tự sinh showtime_seats)."
      />

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3 sm:flex-row">
          <div>
            <CardTitle className="text-base">Lịch chiếu & Giá gốc (`base_price`)</CardTitle>
            <CardDescription>
              Giờ nhập/hiển thị theo Asia/Ho_Chi_Minh; lưu DB UTC; khóa dòng hall khi tạo để tránh
              trùng lịch.
            </CardDescription>
          </div>
          <Button size="sm" disabled className="gap-1.5 text-xs">
            <Plus className="size-3.5" />
            <span>Tạo suất chiếu</span>
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Phim</TableHead>
                <TableHead>Phòng</TableHead>
                <TableHead>Bắt đầu (+07:00)</TableHead>
                <TableHead className="text-right">Giá gốc (VND)</TableHead>
                <TableHead>Trạng thái</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">Hành Trình Vô Tận (Mẫu UI)</TableCell>
                <TableCell>Phòng chiếu 3</TableCell>
                <TableCell className="font-mono text-xs">30/11/2026 19:30</TableCell>
                <TableCell className="text-right font-mono text-xs">70.000 ₫</TableCell>
                <TableCell>
                  <Badge variant="secondary">Placeholder</Badge>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

export function AdminUsersPage() {
  const [search, setSearch] = useState('')

  return (
    <div className="space-y-4">
      <PageStateNotice
        ownerLabel="FR-05 • Member A"
        description="Quản lý Tài khoản /admin/users (placeholder F08 — khóa tài khoản sẽ revoke mọi refresh_sessions)."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Danh sách tài khoản</CardTitle>
          <CardDescription>
            Tìm kiếm theo tên/email, khóa hoặc mở khóa tài khoản (`ACTIVE` / `LOCKED`).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Tìm kiếm tài khoản"
              placeholder="Tìm theo tên hoặc email..."
              className="pl-9 text-xs"
            />
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Họ tên</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">Tài khoản mẫu</TableCell>
                <TableCell className="font-mono text-xs">user.sample@cineflow.local</TableCell>
                <TableCell>
                  <Badge variant="outline">CUSTOMER</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">Placeholder</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm" className="text-xs" disabled>
                    Khóa / Mở khóa
                  </Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
