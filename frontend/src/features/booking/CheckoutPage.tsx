import { useState } from 'react'
import { AlertTriangle, Check, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { PageStateNotice } from '@/components/PageStateNotice'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function CheckoutPage() {
  const { bookingId } = useParams()
  const [outcome, setOutcome] = useState<'SUCCESS' | 'FAILED'>('SUCCESS')
  const [notice, setNotice] = useState<string | null>(null)

  return (
    <div className="space-y-4">
      <PageStateNotice
        ownerLabel="FR-13, FR-14, FR-15 • Member B"
        description={`Màn hình Checkout / Thanh toán mô phỏng /checkout/${bookingId ?? 'demo'} (placeholder F08 — chưa gọi POST /bookings/:id/payments).`}
      />

      <div className="grid gap-4 lg:grid-cols-[260px_1fr_320px]">
        <Card className="border-white/10 bg-[#111726]/90">
          <CardHeader>
            <CardTitle className="text-sm text-white">Tiến trình đặt vé</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { step: 1, title: 'Chọn phim', done: true, active: false },
              { step: 2, title: 'Chọn suất chiếu', done: true, active: false },
              { step: 3, title: 'Chọn ghế', done: true, active: false },
              { step: 4, title: 'Thanh toán', done: false, active: true },
            ].map((item) => (
              <div
                key={item.step}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs ${
                  item.active
                    ? 'bg-gradient-to-r from-[#FF4D2E]/20 to-transparent font-semibold text-white ring-1 ring-[#FF4D2E]/40'
                    : 'text-slate-300'
                }`}
              >
                <span
                  className={`flex size-6 items-center justify-center rounded-full font-mono text-[11px] ${
                    item.active
                      ? 'bg-gradient-to-r from-[#FF4D2E] to-[#F97316] text-white'
                      : 'bg-white/10 text-white'
                  }`}
                >
                  {item.done ? <Check className="size-3.5" /> : item.step}
                </span>
                <span>{item.title}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-white/10 bg-[#111726]/90">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg text-white">
                Thanh toán mô phỏng (Mock Payment)
              </CardTitle>
              <CardDescription>
                Không nhập thông tin thẻ thật. Chọn kết quả mô phỏng để kiểm tra luồng xác nhận.
              </CardDescription>
            </div>
            <Badge className="gap-1.5 bg-amber-500/15 font-mono text-amber-300">
              <Clock className="size-3.5" />
              <span>04:58 (hiển thị)</span>
            </Badge>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setOutcome('SUCCESS')
                  setNotice(null)
                }}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                  outcome === 'SUCCESS'
                    ? 'border-emerald-500/60 bg-emerald-500/10 text-white'
                    : 'border-white/12 bg-white/[0.03] text-slate-300'
                }`}
              >
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-sm font-semibold">Mô phỏng Thành công (`SUCCESS`)</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Xác nhận booking, khóa ghế BOOKED và cấp Booking Code duy nhất.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOutcome('FAILED')
                  setNotice(null)
                }}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                  outcome === 'FAILED'
                    ? 'border-rose-500/60 bg-rose-500/10 text-white'
                    : 'border-white/12 bg-white/[0.03] text-slate-300'
                }`}
              >
                <XCircle className="mt-0.5 size-5 shrink-0 text-rose-400" />
                <div>
                  <p className="text-sm font-semibold">Mô phỏng Thất bại (`FAILED`)</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ghi nhận attempt thất bại; được thử lại nếu hold 5 phút vẫn còn hạn.
                  </p>
                </div>
              </button>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>
                Lưu ý nghiệp vụ: Sau khi thanh toán thành công (`CONFIRMED`), vé không hỗ trợ hủy
                hoặc hoàn tiền.
              </span>
            </div>

            {notice && (
              <p className="rounded-xl border border-white/15 bg-white/[0.04] p-3 text-xs text-slate-200">
                {notice}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-white/10 bg-[#111726]/95">
          <CardHeader>
            <CardTitle className="text-base text-white">Tóm tắt đơn giữ ghế</CardTitle>
            <CardDescription>Đơn mẫu: {bookingId ?? 'demo'}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="space-y-2 border-y border-white/10 py-3 text-slate-300">
              <div className="flex justify-between">
                <span>Phim</span>
                <span className="font-medium text-white">Hành Trình Vô Tận</span>
              </div>
              <div className="flex justify-between">
                <span>Suất</span>
                <span className="font-mono text-white">19:30 • Phòng 3</span>
              </div>
              <div className="flex justify-between">
                <span>Ghế mẫu</span>
                <span className="font-mono text-white">E7, E8 (2 chỗ)</span>
              </div>
              <div className="flex justify-between pt-2 text-sm font-bold text-white">
                <span>Tổng tiền</span>
                <span className="font-mono">140.000 ₫</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <Button
                type="button"
                onClick={() =>
                  setNotice(
                    `Placeholder F08: sẽ gửi POST /api/v1/bookings/${bookingId ?? 'demo'}/payments với outcome=${outcome} kèm idempotencyKey.`,
                  )
                }
                className="h-10 w-full bg-gradient-to-r from-[#FF4D2E] to-[#F97316] font-semibold text-white"
              >
                Xác nhận thanh toán mô phỏng
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setNotice(
                    `Placeholder F08: nút hủy hold sẽ gọi POST /api/v1/bookings/${bookingId ?? 'demo'}/cancel.`,
                  )
                }
                className="h-9 w-full border-white/15 bg-white/[0.04] text-slate-200"
              >
                Hủy giữ ghế
              </Button>

              <Link
                to="/bookings/demo"
                className="block pt-1 text-center text-xs text-slate-400 hover:text-white"
              >
                Xem trang chi tiết vé mẫu →
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
