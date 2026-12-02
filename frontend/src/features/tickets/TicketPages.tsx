import { Ticket } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { PageStateNotice } from '@/components/PageStateNotice'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface SampleBooking {
  id: string
  code: string | null
  movie: string
  showtime: string
  hall: string
  seats: string
  total: string
  status: 'CONFIRMED' | 'PENDING'
  statusLabel: string
}

const SAMPLE_BOOKINGS: readonly SampleBooking[] = [
  {
    id: 'demo',
    code: 'CF-DEMO-001',
    movie: 'Hành Trình Vô Tận',
    showtime: '30/11/2026 19:30',
    hall: 'Phòng chiếu 3',
    seats: 'E7, E8 (2 chỗ)',
    total: '140.000 ₫',
    status: 'CONFIRMED',
    statusLabel: 'Đã xác nhận',
  },
  {
    id: 'demo-pending',
    code: null,
    movie: 'Nhịp Đập Thành Phố',
    showtime: '01/12/2026 20:00',
    hall: 'Phòng chiếu 1',
    seats: 'J1-J2 (2 chỗ)',
    total: '170.000 ₫',
    status: 'PENDING',
    statusLabel: 'Đang giữ ghế',
  },
]

export function BookingsListPage() {
  return (
    <div className="space-y-4">
      <PageStateNotice
        ownerLabel="FR-16 • Member B"
        description="Lịch sử đặt vé cá nhân /bookings (placeholder F08 — dữ liệu mẫu, chưa gọi GET /me/bookings)."
      />

      <Card className="border-white/10 bg-[#111726]/90">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="text-lg text-white">Vé của tôi</CardTitle>
            <CardDescription>
              Hiển thị booking của tài khoản đang đăng nhập theo múi giờ Asia/Ho_Chi_Minh.
            </CardDescription>
          </div>
          <Link to="/showtimes/demo/seats">
            <Button
              size="sm"
              className="bg-gradient-to-r from-[#FF4D2E] to-[#F97316] text-xs text-white"
            >
              Đặt vé mới
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-white/10 hover:bg-transparent">
                <TableHead className="text-slate-300">Booking Code</TableHead>
                <TableHead className="text-slate-300">Phim & Suất chiếu</TableHead>
                <TableHead className="text-slate-300">Phòng / Ghế</TableHead>
                <TableHead className="text-right text-slate-300">Tổng tiền</TableHead>
                <TableHead className="text-slate-300">Trạng thái</TableHead>
                <TableHead className="text-right text-slate-300">Chi tiết</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {SAMPLE_BOOKINGS.map((row) => (
                <TableRow key={row.id} className="border-white/10">
                  <TableCell className="font-mono text-xs font-semibold text-amber-300">
                    {row.code ?? '—'}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-white">{row.movie}</p>
                    <p className="text-xs text-muted-foreground">{row.showtime}</p>
                  </TableCell>
                  <TableCell className="text-xs text-slate-300">
                    <p>{row.hall}</p>
                    <p className="font-mono text-muted-foreground">{row.seats}</p>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-white">
                    {row.total}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={row.status === 'CONFIRMED' ? 'default' : 'outline'}
                      className={
                        row.status === 'CONFIRMED'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'border-amber-500/40 text-amber-300'
                      }
                    >
                      {row.statusLabel}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link to={`/bookings/${row.id}`}>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-white/15 bg-white/[0.04] text-xs"
                      >
                        Xem vé
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

export function BookingDetailPage() {
  const { id } = useParams()
  const booking = SAMPLE_BOOKINGS.find((item) => item.id === id)

  if (!booking) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <PageStateNotice
          ownerLabel="FR-15 & FR-16 • Member B"
          description={`Chi tiết vé & Booking Code /bookings/${id ?? ''} (placeholder F08 — chưa gọi GET /me/bookings/:id).`}
        />

        <Card className="border-white/10 bg-[#111726]/95">
          <CardHeader>
            <CardTitle className="text-lg text-white">Không tìm thấy đơn đặt vé</CardTitle>
            <CardDescription>
              Mã đơn <span className="font-mono text-slate-200">{id ?? '—'}</span> không tồn tại
              trong dữ liệu mẫu F08.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Link to="/bookings">
              <Button variant="outline" size="sm" className="border-white/15 bg-white/[0.04]">
                ← Quay lại lịch sử vé
              </Button>
            </Link>
            <Link to="/">
              <Button size="sm" className="bg-gradient-to-r from-[#FF4D2E] to-[#F97316] text-white">
                Về trang chủ phim
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const isConfirmed = booking.status === 'CONFIRMED'

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageStateNotice
        ownerLabel="FR-15 & FR-16 • Member B"
        description={`Chi tiết vé & Booking Code /bookings/${booking.id} (placeholder F08 — chưa gọi GET /me/bookings/:id).`}
      />

      <Card className="border-white/10 bg-[#111726]/95">
        <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF4D2E] to-[#F97316] text-white">
              <Ticket className="size-5" />
            </div>
            <div>
              <CardTitle className="text-lg text-white">Chi tiết vé xem phim (Mẫu)</CardTitle>
              <CardDescription>Mã đơn: {booking.id}</CardDescription>
            </div>
          </div>
          <Badge
            variant={isConfirmed ? 'default' : 'outline'}
            className={
              isConfirmed
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'border-amber-500/40 text-amber-300'
            }
          >
            {booking.statusLabel}
          </Badge>
        </CardHeader>

        <CardContent className="space-y-5 pt-5 text-sm">
          {isConfirmed && booking.code ? (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-center">
              <p className="text-xs text-amber-200 uppercase">Booking Code (không dùng QR)</p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-[0.2em] text-white">
                {booking.code}
              </p>
              <p className="mt-1.5 text-[11px] text-amber-200/80">
                Vé đã xác nhận thanh toán thành công không hỗ trợ hủy hoặc hoàn tiền.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-100">
              <p className="font-semibold text-amber-200">
                Đơn đang giữ ghế — chưa có Booking Code
              </p>
              <p className="mt-1 text-amber-100/85">
                Hệ thống chỉ sinh mã Booking Code sau khi hoàn tất thanh toán mô phỏng (`SUCCESS`)
                trong thời hạn giữ ghế 5 phút.
              </p>
            </div>
          )}

          <div className="grid gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs sm:grid-cols-2">
            <div>
              <p className="text-muted-foreground">Phim</p>
              <p className="mt-0.5 font-semibold text-white">{booking.movie}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Phòng & Suất chiếu</p>
              <p className="mt-0.5 font-mono text-white">
                {booking.hall} • {booking.showtime}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">{isConfirmed ? 'Ghế đã đặt' : 'Ghế đang giữ'}</p>
              <p className="mt-0.5 font-mono text-white">{booking.seats}</p>
            </div>
            <div>
              <p className="text-muted-foreground">
                {isConfirmed ? 'Tổng thanh toán mô phỏng' : 'Tổng tiền tạm tính'}
              </p>
              <p className="mt-0.5 font-mono font-bold text-white">{booking.total}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to="/bookings">
              <Button variant="outline" size="sm" className="border-white/15 bg-white/[0.04]">
                ← Quay lại lịch sử vé
              </Button>
            </Link>
            {!isConfirmed ? (
              <Link to={`/checkout/${booking.id}`}>
                <Button
                  size="sm"
                  className="bg-gradient-to-r from-[#FF4D2E] to-[#F97316] text-white"
                >
                  Tiếp tục thanh toán mô phỏng
                </Button>
              </Link>
            ) : (
              <Link to="/">
                <Button
                  size="sm"
                  className="bg-gradient-to-r from-[#FF4D2E] to-[#F97316] text-white"
                >
                  Về trang chủ phim
                </Button>
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
