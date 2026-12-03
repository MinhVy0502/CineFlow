import { BarChart3, CalendarClock, Film, Ticket } from 'lucide-react'
import { Link } from 'react-router-dom'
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
import { BackendHealthCard } from '@/features/health/BackendHealthCard'

const KPI_PLACEHOLDERS = [
  {
    label: 'Doanh thu mô phỏng',
    value: '— ₫',
    hint: 'Tổng từ payment SUCCESS (FR-18)',
    icon: BarChart3,
  },
  {
    label: 'Vé đã bán (capacity)',
    value: '— vé',
    hint: 'Ghế COUPLE tính 2 vé (D07)',
    icon: Ticket,
  },
  {
    label: 'Booking xác nhận',
    value: '— đơn',
    hint: 'Trạng thái CONFIRMED',
    icon: Film,
  },
  {
    label: 'Suất chiếu mở bán',
    value: '— suất',
    hint: 'Cách nhau tối thiểu 15 phút',
    icon: CalendarClock,
  },
] as const

export function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <PageStateNotice
        ownerLabel="FR-19 • Member B"
        description="Dashboard Admin /admin (placeholder F08 — chưa nối GET /api/v1/admin/dashboard, không hiển thị số liệu giả như dữ liệu thật)."
      />

      <BackendHealthCard />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPI_PLACEHOLDERS.map((kpi) => {
          const Icon = kpi.icon
          return (
            <Card key={kpi.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="text-xs font-medium">{kpi.label}</CardDescription>
                <Icon className="size-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="font-mono text-2xl font-bold text-foreground">{kpi.value}</div>
                <p className="mt-1 text-xs text-muted-foreground">{kpi.hint}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Booking gần đây (Placeholder)</CardTitle>
              <CardDescription>
                Cấu trúc bảng sẵn sàng để nối dữ liệu thực từ Backend sau Phase 1.
              </CardDescription>
            </div>
            <Link to="/admin/bookings">
              <Button variant="outline" size="sm" className="text-xs">
                Xem tất cả
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Booking Code</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Suất chiếu</TableHead>
                  <TableHead className="text-right">Tổng tiền (VND)</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    CF-SAMPLE-01
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    Dữ liệu mẫu placeholder
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    30/11/2026 19:30
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground">
                    0 ₫
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">Chưa kết nối API</Badge>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Truy cập nhanh phân hệ</CardTitle>
            <CardDescription>Điều hướng các màn hình quản trị của A và B</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <Link to="/admin/movies" className="block">
              <Button variant="outline" className="w-full justify-between text-xs">
                <span>Quản lý Phim (A)</span>
                <span>→</span>
              </Button>
            </Link>
            <Link to="/admin/halls" className="block">
              <Button variant="outline" className="w-full justify-between text-xs">
                <span>Phòng & Sơ đồ ghế (A)</span>
                <span>→</span>
              </Button>
            </Link>
            <Link to="/admin/showtimes" className="block">
              <Button variant="outline" className="w-full justify-between text-xs">
                <span>Suất chiếu & Giá (A)</span>
                <span>→</span>
              </Button>
            </Link>
            <Link to="/admin/revenue" className="block">
              <Button variant="outline" className="w-full justify-between text-xs">
                <span>Doanh thu mô phỏng (B)</span>
                <span>→</span>
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
