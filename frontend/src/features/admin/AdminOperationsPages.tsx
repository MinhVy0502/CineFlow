import { useState } from 'react'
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

export function AdminBookingsPage() {
  return (
    <div className="space-y-4">
      <PageStateNotice
        ownerLabel="FR-17 • Member B"
        description="Quản lý Booking /admin/bookings (placeholder F08 — sẽ nối GET /api/v1/admin/bookings; không cho hủy vé đã CONFIRMED)."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Danh sách Booking hệ thống</CardTitle>
          <CardDescription>
            Theo dõi và lọc booking theo trạng thái (`PENDING`, `CONFIRMED`, `CANCELLED`,
            `EXPIRED`).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Booking Code</TableHead>
                <TableHead>Khách hàng</TableHead>
                <TableHead>Suất chiếu</TableHead>
                <TableHead className="text-right">Chỗ ngồi</TableHead>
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
                  —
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
    </div>
  )
}

export function AdminRevenuePage() {
  const [groupBy, setGroupBy] = useState<'day' | 'month'>('day')

  return (
    <div className="space-y-4">
      <PageStateNotice
        ownerLabel="FR-18 • Member B"
        description="Báo cáo doanh thu mô phỏng /admin/revenue (placeholder F08 — sẽ nối GET /api/v1/admin/statistics/revenue)."
      />

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3 sm:flex-row">
          <div>
            <CardTitle className="text-base">Thống kê doanh thu mô phỏng</CardTitle>
            <CardDescription>
              Chỉ tính giao dịch payment `SUCCESS` theo `paid_at` tại múi giờ `Asia/Ho_Chi_Minh`.
              Ghế `COUPLE` tính 2 vé. Không phải giao dịch tiền thật.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={groupBy === 'day' ? 'default' : 'outline'}
              onClick={() => setGroupBy('day')}
              className="text-xs"
            >
              Theo ngày
            </Button>
            <Button
              type="button"
              size="sm"
              variant={groupBy === 'month' ? 'default' : 'outline'}
              onClick={() => setGroupBy('month')}
              className="text-xs"
            >
              Theo tháng
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-lg gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="rev-from" className="block text-xs font-medium text-muted-foreground">
                Từ ngày
              </label>
              <Input id="rev-from" type="date" defaultValue="2026-11-30" className="text-xs" />
            </div>
            <div className="space-y-1">
              <label htmlFor="rev-to" className="block text-xs font-medium text-muted-foreground">
                Đến ngày
              </label>
              <Input id="rev-to" type="date" defaultValue="2026-12-02" className="text-xs" />
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kỳ ({groupBy === 'day' ? 'Ngày' : 'Tháng'})</TableHead>
                <TableHead className="text-right">Booking SUCCESS</TableHead>
                <TableHead className="text-right">Số vé (COUPLE = 2)</TableHead>
                <TableHead className="text-right">Doanh thu mô phỏng (VND)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {groupBy === 'day' ? '2026-11-30' : '2026-11'}
                </TableCell>
                <TableCell className="text-right font-mono text-xs text-muted-foreground">
                  —
                </TableCell>
                <TableCell className="text-right font-mono text-xs text-muted-foreground">
                  —
                </TableCell>
                <TableCell className="text-right font-mono text-xs text-muted-foreground">
                  0 ₫ (Placeholder)
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
