import { useMemo, useState } from 'react'
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Crown,
  Heart,
  Info,
  Monitor,
  RefreshCw,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MoviePosterArtwork, TheaterHeroBackdrop } from '@/features/foundation/CinemaArtwork'
import { env } from '@/lib/env'

type SeatType = 'STANDARD' | 'VIP' | 'COUPLE'
type SeatStatus = 'AVAILABLE' | 'HELD' | 'BOOKED'

interface SeatNode {
  id: string
  row: string
  label: string
  type: SeatType
  capacity: 1 | 2
  status: SeatStatus
  aisleAfter?: number
}

const BASE_PRICE_VND = 70_000
const SURCHARGE_BY_TYPE: Record<SeatType, number> = {
  STANDARD: 0,
  VIP: 25_000,
  COUPLE: 30_000,
}

const MAX_SEAT_CAPACITY = 8

const ROW_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'] as const

const BOOKED_IDS = new Set(['B4', 'B5', 'C7', 'F6', 'F7', 'G4', 'G8', 'H9'])
const HELD_IDS = new Set(['D6', 'D7'])
const VIP_IDS = new Set(['D4', 'D5', 'D10', 'D11', 'E4', 'E5', 'E10', 'E11'])

function buildSampleSeatRows(): SeatNode[][] {
  const standardRows = ROW_LABELS.map((row) => {
    const seats: SeatNode[] = []
    for (let col = 1; col <= 14; col += 1) {
      const id = `${row}${col}`
      const isVip = VIP_IDS.has(id)
      const status: SeatStatus = BOOKED_IDS.has(id)
        ? 'BOOKED'
        : HELD_IDS.has(id)
          ? 'HELD'
          : 'AVAILABLE'

      seats.push({
        id,
        row,
        label: id,
        type: isVip ? 'VIP' : 'STANDARD',
        capacity: 1,
        status,
        aisleAfter: col === 2 || col === 12 ? col : undefined,
      })
    }
    return seats
  })

  const coupleRow: SeatNode[] = [
    { id: 'J1-J2', row: 'J', label: 'J1-J2', type: 'COUPLE', capacity: 2, status: 'AVAILABLE' },
    { id: 'J3-J4', row: 'J', label: 'J3-J4', type: 'COUPLE', capacity: 2, status: 'BOOKED' },
    { id: 'J5-J6', row: 'J', label: 'J5-J6', type: 'COUPLE', capacity: 2, status: 'AVAILABLE' },
    { id: 'J7-J8', row: 'J', label: 'J7-J8', type: 'COUPLE', capacity: 2, status: 'HELD' },
  ]

  return [...standardRows, coupleRow]
}

const SAMPLE_SEAT_ROWS = buildSampleSeatRows()
const ALL_SEATS_MAP = new Map(SAMPLE_SEAT_ROWS.flat().map((seat) => [seat.id, seat]))

function getSeatPriceVnd(seat: SeatNode): number {
  if (seat.type === 'COUPLE') {
    // D01: 2 x base_price + surcharge_COUPLE (tính phụ phí 1 lần cho cả cặp)
    return 2 * BASE_PRICE_VND + SURCHARGE_BY_TYPE.COUPLE
  }
  return BASE_PRICE_VND + SURCHARGE_BY_TYPE[seat.type]
}

function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} ₫`
}

export function FoundationPage() {
  const [selectedIds, setSelectedIds] = useState<string[]>(['E7', 'E8'])
  const [previewNotice, setPreviewNotice] = useState<string | null>(null)

  const selectedSeats = useMemo(
    () => selectedIds.map((id) => ALL_SEATS_MAP.get(id)).filter((s): s is SeatNode => Boolean(s)),
    [selectedIds],
  )

  const usedCapacity = useMemo(
    () => selectedSeats.reduce((sum, seat) => sum + seat.capacity, 0),
    [selectedSeats],
  )

  const priceBreakdown = useMemo(() => {
    const groups: Record<SeatType, { count: number; total: number }> = {
      STANDARD: { count: 0, total: 0 },
      VIP: { count: 0, total: 0 },
      COUPLE: { count: 0, total: 0 },
    }
    for (const seat of selectedSeats) {
      groups[seat.type].count += 1
      groups[seat.type].total += getSeatPriceVnd(seat)
    }
    return groups
  }, [selectedSeats])

  const totalAmount = useMemo(
    () => selectedSeats.reduce((sum, seat) => sum + getSeatPriceVnd(seat), 0),
    [selectedSeats],
  )

  function handleToggleSeat(seat: SeatNode) {
    if (seat.status !== 'AVAILABLE') return
    setPreviewNotice(null)

    if (selectedIds.includes(seat.id)) {
      setSelectedIds((prev) => prev.filter((id) => id !== seat.id))
      return
    }

    if (usedCapacity + seat.capacity > MAX_SEAT_CAPACITY) {
      setPreviewNotice(
        `Mỗi lần đặt chỉ giữ tối đa ${MAX_SEAT_CAPACITY} chỗ ngồi (ghế đôi tính 2 chỗ).`,
      )
      return
    }

    setSelectedIds((prev) => [...prev, seat.id])
  }

  return (
    <div className="grid items-stretch gap-4 lg:grid-cols-[260px_minmax(0,1fr)_316px]">
      {/* CỘT TRÁI: Stepper 4 bước + Card poster phim */}
      <aside className="flex flex-col justify-between gap-5 rounded-2xl border border-white/10 bg-[#111726]/90 p-4">
        <div>
          <ol className="relative space-y-4">
            {[
              { step: 1, title: 'Chọn phim', status: 'done' },
              { step: 2, title: 'Chọn suất chiếu', status: 'done' },
              { step: 3, title: 'Chọn ghế', status: 'active' },
              { step: 4, title: 'Thanh toán', status: 'upcoming' },
            ].map((item, idx) => {
              const isActive = item.status === 'active'
              const isDone = item.status === 'done'
              return (
                <li
                  key={item.step}
                  className={`relative flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors ${
                    isActive
                      ? 'bg-gradient-to-r from-[#FF4D2E]/20 via-[#FF4D2E]/8 to-transparent ring-1 ring-[#FF4D2E]/35'
                      : ''
                  }`}
                >
                  {idx < 3 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-9 left-[21px] h-5 w-px bg-white/12"
                    />
                  )}
                  <span
                    className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                      isActive
                        ? 'bg-gradient-to-br from-[#FF4D2E] to-[#F97316] text-white shadow-[0_0_16px_rgba(255,77,46,0.55)]'
                        : isDone
                          ? 'border border-white/20 bg-white/10 text-white'
                          : 'border border-white/10 bg-white/[0.03] text-muted-foreground'
                    }`}
                  >
                    {isDone ? <Check className="size-3.5" /> : item.step}
                  </span>
                  <span
                    className={`text-xs ${
                      isActive
                        ? 'font-semibold text-white'
                        : isDone
                          ? 'font-medium text-slate-200'
                          : 'text-muted-foreground'
                    }`}
                  >
                    {item.title}
                  </span>
                </li>
              )
            })}
          </ol>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-4">
          <MoviePosterArtwork />

          <div className="space-y-2">
            <h2 className="text-base font-bold text-white">Hành Trình Vô Tận</h2>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              <Badge
                variant="outline"
                className="h-5 rounded-md border-white/15 bg-white/[0.04] px-1.5 font-mono text-[10px] text-slate-200"
              >
                T13
              </Badge>
              <span>•</span>
              <span>145 phút</span>
            </div>
            <p className="text-xs font-medium text-slate-300">Viễn tưởng, Phiêu lưu</p>
            <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
              Phi hành đoàn vượt qua vành đai sao để tìm vùng đất mới cho nhân loại giữa cơn bão
              năng lượng vũ trụ.
            </p>
          </div>
        </div>
      </aside>

      {/* CỘT GIỮA: Hero Banner Phim + Sơ đồ ghế */}
      <section className="flex min-w-0 flex-col gap-4">
        {/* Hero Banner */}
        <div className="relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#111726] p-5 md:p-6">
          <TheaterHeroBackdrop />
          <div className="relative z-10 max-w-md space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="text-[#F59E0B]">CineFlow</span>
              <span className="text-muted-foreground">•</span>
              <span className="text-slate-200">Phòng chiếu 3</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white md:text-[28px]">
              Hành Trình Vô Tận
            </h1>
            <p className="text-xs text-slate-300">
              Thứ Hai, 30/11/2026 &nbsp;•&nbsp; 19:30 &nbsp;•&nbsp; Phòng chiếu 3
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="rounded-md border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] text-slate-200">
                145 phút
              </span>
              <span className="rounded-md border border-white/12 bg-white/[0.06] px-2.5 py-1 font-mono text-[11px] text-slate-200">
                Giá gốc {formatVnd(BASE_PRICE_VND)}
              </span>
              <span className="rounded-md border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-2.5 py-1 text-[11px] text-amber-300">
                Giao diện mẫu F07
              </span>
            </div>
          </div>
        </div>

        {/* Sơ đồ chọn ghế */}
        <div className="flex flex-1 flex-col justify-between rounded-2xl border border-white/10 bg-[#111726]/90 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-white">Chọn ghế của bạn</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setPreviewNotice(
                  'Đã làm mới sơ đồ ghế mẫu (ở F13+ sẽ gọi GET /showtimes/:id/seats).',
                )
              }
              className="h-8 gap-1.5 rounded-lg border-white/15 bg-white/[0.04] px-3 text-xs text-slate-200 hover:bg-white/10"
            >
              <RefreshCw className="size-3.5" />
              Làm mới ghế
            </Button>
          </div>

          {/* Màn hình cong phát sáng */}
          <div className="mt-4 flex flex-col items-center">
            <svg viewBox="0 0 520 34" className="w-full max-w-[520px]" aria-hidden="true">
              <defs>
                <linearGradient id="screenArc" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FF4D2E" stopOpacity="0.1" />
                  <stop offset="50%" stopColor="#FF4D2E" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#FF4D2E" stopOpacity="0.1" />
                </linearGradient>
                <radialGradient id="screenGlowDown" cx="50%" cy="0%" r="70%">
                  <stop offset="0%" stopColor="#FF4D2E" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#FF4D2E" stopOpacity="0" />
                </radialGradient>
              </defs>
              <path d="M 28 24 Q 260 2 492 24 L 492 34 L 28 34 Z" fill="url(#screenGlowDown)" />
              <path
                d="M 28 24 Q 260 2 492 24"
                fill="none"
                stroke="url(#screenArc)"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>
            <span className="-mt-2 font-mono text-[10px] tracking-[0.45em] text-slate-400 uppercase">
              SCREEN
            </span>
          </div>

          {/* Lưới ghế có cuộn ngang mượt trên mobile */}
          <div className="mt-5 overflow-x-auto pb-2">
            <div className="mx-auto flex min-w-[540px] max-w-[600px] flex-col gap-2">
              {SAMPLE_SEAT_ROWS.map((rowSeats, rowIndex) => {
                const rowLabel = rowSeats[0]?.row ?? ''
                const isCoupleRow = rowLabel === 'J'

                return (
                  <div key={rowLabel} className="flex items-center gap-3">
                    <span className="w-4 shrink-0 text-center font-mono text-[11px] font-medium text-slate-400">
                      {rowLabel}
                    </span>

                    <div
                      className={`flex flex-1 items-center justify-center ${
                        isCoupleRow ? 'gap-3 pt-1' : 'gap-1.5'
                      }`}
                    >
                      {rowSeats.map((seat) => {
                        const isSelected = selectedIds.includes(seat.id)
                        const isDisabled = seat.status !== 'AVAILABLE'

                        let seatStyle =
                          'border-white/12 bg-gradient-to-b from-[#273046] to-[#1A2133] text-slate-300 shadow-[0_3px_0_#0A0E17] hover:border-white/35 hover:text-white'

                        if (seat.type === 'VIP' && seat.status === 'AVAILABLE' && !isSelected) {
                          seatStyle =
                            'border-amber-400/70 bg-gradient-to-b from-[#F59E0B] to-[#C27803] text-[#1A1204] shadow-[0_3px_0_#78350F,0_0_12px_rgba(245,158,11,0.35)] hover:brightness-110'
                        }

                        if (isSelected) {
                          seatStyle =
                            'border-[#FB923C] bg-gradient-to-b from-[#FF5B37] to-[#E03516] text-white shadow-[0_3px_0_#7C1D0B,0_0_16px_rgba(255,77,46,0.55)]'
                        } else if (seat.status === 'HELD') {
                          seatStyle =
                            'cursor-not-allowed border-dashed border-amber-500/60 bg-amber-500/15 text-amber-300 opacity-85'
                        } else if (seat.status === 'BOOKED') {
                          seatStyle =
                            'cursor-not-allowed border-white/8 bg-[#1E2638]/75 text-slate-500 opacity-50'
                        }

                        return (
                          <div key={seat.id} className="contents">
                            <button
                              type="button"
                              disabled={isDisabled}
                              onClick={() => handleToggleSeat(seat)}
                              aria-label={`Ghế ${seat.label}, loại ${seat.type}, ${seat.status === 'AVAILABLE' ? (isSelected ? 'Đang chọn' : 'Trống') : seat.status === 'HELD' ? 'Đang giữ 5 phút' : 'Đã đặt'}, giá ${formatVnd(getSeatPriceVnd(seat))}`}
                              title={`${seat.label} • ${seat.type} • ${formatVnd(getSeatPriceVnd(seat))}`}
                              className={`flex items-center justify-center rounded-md border font-mono text-[10px] font-semibold transition-all ${
                                seat.type === 'COUPLE' ? 'h-8 w-24 gap-1.5' : 'h-7 w-7.5'
                              } ${seatStyle}`}
                            >
                              {seat.status === 'BOOKED' ? (
                                <X className="size-3" />
                              ) : seat.status === 'HELD' ? (
                                <Clock className="size-3" />
                              ) : isSelected ? (
                                <span className="flex items-center gap-0.5">
                                  <Check className="size-2.5" />
                                  {seat.type === 'COUPLE' ? seat.label : ''}
                                </span>
                              ) : seat.type === 'VIP' ? (
                                <Crown className="size-3.5 fill-current" />
                              ) : seat.type === 'COUPLE' ? (
                                <span className="flex items-center gap-1">
                                  <Heart className="size-3" />
                                  {seat.label}
                                </span>
                              ) : (
                                <span className="size-1 rounded-full bg-white/35" />
                              )}
                            </button>

                            {seat.aisleAfter && rowIndex >= 0 && (
                              <span className="w-2.5 shrink-0" />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Chú giải (Legend) đúng chuẩn F03 & SRS */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[11px] text-slate-300">
            <span className="flex items-center gap-2">
              <span className="size-4 rounded border border-white/15 bg-gradient-to-b from-[#273046] to-[#1A2133]" />
              Trống
            </span>
            <span className="flex items-center gap-2">
              <span className="flex size-4 items-center justify-center rounded border border-[#FB923C] bg-gradient-to-b from-[#FF5B37] to-[#E03516] text-white">
                <Check className="size-2.5" />
              </span>
              Đang chọn
            </span>
            <span className="flex items-center gap-2">
              <span className="flex size-4 items-center justify-center rounded border border-dashed border-amber-500/70 bg-amber-500/20 text-amber-300">
                <Clock className="size-2.5" />
              </span>
              Đang giữ (5p)
            </span>
            <span className="flex items-center gap-2">
              <span className="flex size-4 items-center justify-center rounded border border-white/10 bg-[#1E2638]/75 text-slate-500 opacity-60">
                <X className="size-2.5" />
              </span>
              Đã đặt
            </span>
            <span className="flex items-center gap-2">
              <span className="flex size-4 items-center justify-center rounded border border-amber-400/70 bg-amber-500 text-[#1A1204]">
                <Crown className="size-2.5 fill-current" />
              </span>
              Ghế VIP
            </span>
            <span className="flex items-center gap-2">
              <span className="flex h-4 w-7 items-center justify-center rounded border border-white/20 bg-[#273046] text-rose-300">
                <Heart className="size-2.5" />
              </span>
              Ghế đôi (2 chỗ)
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0D1322]/90 px-3.5 py-2.5 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <Monitor className="size-3.5 text-slate-400" />
              <span>Phòng chiếu 3</span>
              <span className="text-slate-600">•</span>
              <span className="font-mono text-slate-400">{env.VITE_API_BASE_URL}</span>
            </div>
            <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Info className="size-3.5" />
              Dữ liệu minh họa UI (chưa gọi API)
            </span>
          </div>
        </div>
      </section>

      {/* CỘT PHẢI: Lựa chọn của bạn (Your Selection) */}
      <aside className="flex flex-col justify-between gap-4">
        <div className="flex flex-1 flex-col justify-between rounded-2xl border border-white/10 bg-[#111726]/95 p-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Lựa chọn của bạn</h2>
              <Badge
                variant="outline"
                className="border-white/15 bg-white/[0.04] font-mono text-[11px] text-amber-300"
              >
                {usedCapacity} / {MAX_SEAT_CAPACITY} chỗ
              </Badge>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
              <MoviePosterArtwork compact />
              <div className="min-w-0 space-y-1">
                <p className="truncate text-sm font-semibold text-white">Hành Trình Vô Tận</p>
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                    T13
                  </span>
                  <span>•</span>
                  <span>145 phút</span>
                </div>
                <p className="truncate text-[11px] text-slate-400">Viễn tưởng, Phiêu lưu</p>
              </div>
            </div>

            <div className="space-y-2.5 border-y border-white/10 py-3.5 text-xs text-slate-300">
              <div className="flex items-center gap-2.5">
                <Calendar className="size-3.5 text-slate-400" />
                <span>Thứ Hai, 30/11/2026</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="size-3.5 text-slate-400" />
                <span>19:30 (Asia/Ho_Chi_Minh)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Monitor className="size-3.5 text-slate-400" />
                <span>Phòng chiếu 3 • CineFlow</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">Ghế đã chọn ({selectedSeats.length})</span>
                {selectedSeats.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIds([])
                      setPreviewNotice(null)
                    }}
                    className="text-xs font-medium text-[#FF4D2E] hover:underline"
                  >
                    Bỏ chọn hết
                  </button>
                )}
              </div>

              {selectedSeats.length === 0 ? (
                <p className="rounded-lg border border-dashed border-white/12 px-3 py-2 text-xs text-muted-foreground">
                  Chọn ghế trên sơ đồ bên trái để xem tạm tính.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {selectedSeats.map((seat) => (
                    <button
                      key={seat.id}
                      type="button"
                      onClick={() => handleToggleSeat(seat)}
                      title="Bấm để bỏ chọn"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1 font-mono text-xs font-medium text-white hover:border-[#FF4D2E]/60"
                    >
                      <span>{seat.label}</span>
                      {seat.type === 'COUPLE' && (
                        <span className="text-[10px] text-amber-300">(2 chỗ)</span>
                      )}
                      {seat.type === 'VIP' && <Crown className="size-3 text-amber-400" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Bảng giá VND theo D01 & D02 */}
            <div className="space-y-2 border-t border-white/10 pt-3.5 text-xs">
              {priceBreakdown.STANDARD.count > 0 && (
                <div className="flex items-center justify-between text-slate-300">
                  <span>
                    Ghế Thường ({formatVnd(BASE_PRICE_VND)} × {priceBreakdown.STANDARD.count})
                  </span>
                  <span className="font-mono text-white">
                    {formatVnd(priceBreakdown.STANDARD.total)}
                  </span>
                </div>
              )}
              {priceBreakdown.VIP.count > 0 && (
                <div className="flex items-center justify-between text-slate-300">
                  <span>
                    Ghế VIP ({formatVnd(BASE_PRICE_VND + SURCHARGE_BY_TYPE.VIP)} ×{' '}
                    {priceBreakdown.VIP.count})
                  </span>
                  <span className="font-mono text-white">
                    {formatVnd(priceBreakdown.VIP.total)}
                  </span>
                </div>
              )}
              {priceBreakdown.COUPLE.count > 0 && (
                <div className="flex items-center justify-between text-slate-300">
                  <span>
                    Ghế Đôi ({formatVnd(2 * BASE_PRICE_VND + SURCHARGE_BY_TYPE.COUPLE)} ×{' '}
                    {priceBreakdown.COUPLE.count})
                  </span>
                  <span className="font-mono text-white">
                    {formatVnd(priceBreakdown.COUPLE.total)}
                  </span>
                </div>
              )}

              <div className="flex items-baseline justify-between border-t border-white/10 pt-3">
                <span className="text-sm font-medium text-slate-200">Tổng tạm tính</span>
                <span className="font-mono text-xl font-bold text-white">
                  {formatVnd(totalAmount)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            {previewNotice && (
              <p className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                {previewNotice}
              </p>
            )}

            <Button
              type="button"
              disabled={selectedSeats.length === 0}
              onClick={() =>
                setPreviewNotice(
                  `Sẵn sàng giữ ${usedCapacity} chỗ (${selectedSeats.map((s) => s.label).join(', ')}). Luồng hold 5 phút sẽ nối API POST /bookings/hold sau Phase 1.`,
                )
              }
              className="h-11 w-full gap-2 rounded-xl bg-gradient-to-r from-[#FF4D2E] to-[#F97316] text-sm font-semibold text-white shadow-[0_8px_24px_rgba(255,77,46,0.38)] hover:opacity-95 disabled:opacity-45"
            >
              <span>Giữ ghế & Thanh toán</span>
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>

        {/* Quy định đặt vé (thay cho banner Food & Beverages ngoài phạm vi) */}
        <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#191524] via-[#131826] to-[#111726] p-4">
          <p className="text-xs font-semibold text-amber-300">Quy định giữ ghế CineFlow</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
            Giữ ghế trong <span className="font-mono text-white">05:00</span> phút • Tối đa{' '}
            <span className="font-mono text-white">8</span> chỗ/đơn • Vé đã thanh toán không hỗ trợ
            hủy.
          </p>
        </div>
      </aside>
    </div>
  )
}
