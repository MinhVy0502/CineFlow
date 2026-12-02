import { useState } from 'react'
import { Calendar, Clock, Monitor } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { MoviePosterArtwork } from '@/components/CinemaArtwork'
import { PageStateNotice } from '@/components/PageStateNotice'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const SAMPLE_DAYS = ['Hôm nay (30/11)', 'Ngày mai (01/12)', '02/12'] as const

const SAMPLE_SHOWTIMES = [
  { id: 'demo', time: '19:30', hall: 'Phòng chiếu 3', basePrice: '70.000 ₫' },
  { id: 'demo-2', time: '21:45', hall: 'Phòng chiếu 1', basePrice: '75.000 ₫' },
  { id: 'demo-3', time: '22:30', hall: 'Phòng chiếu 2', basePrice: '80.000 ₫' },
] as const

export function MovieDetailPage() {
  const { id } = useParams()
  const [selectedDay, setSelectedDay] = useState<string>(SAMPLE_DAYS[0])

  return (
    <div className="space-y-6">
      <PageStateNotice
        ownerLabel="FR-06 & FR-10 • Member A"
        description={`Trang chi tiết phim & suất chiếu /movies/${id ?? 'demo'} (placeholder F08 — chưa nối API thật).`}
      />

      <div className="grid gap-6 rounded-2xl border border-white/10 bg-[#111726]/90 p-5 md:grid-cols-[240px_1fr] md:p-6">
        <MoviePosterArtwork />

        <div className="flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-[#FF4D2E]/20 text-[#FF4D2E]">Đang công bố</Badge>
              <Badge variant="outline" className="border-white/15 text-slate-300">
                145 phút
              </Badge>
              <Badge variant="outline" className="border-white/15 text-slate-300">
                Viễn tưởng, Phiêu lưu
              </Badge>
            </div>
            <h1 className="text-2xl font-bold text-white md:text-3xl">
              Hành Trình Vô Tận (Mẫu: {id ?? 'demo'})
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              Phi hành đoàn vượt qua vành đai sao để tìm vùng đất mới cho nhân loại giữa cơn bão
              năng lượng vũ trụ. Lịch chiếu được hiển thị theo múi giờ Asia/Ho_Chi_Minh (+07:00).
            </p>
          </div>

          <div className="space-y-4 border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                <Calendar className="size-4 text-[#FF4D2E]" />
                <span>Suất chiếu khả dụng</span>
              </h2>

              <div className="flex flex-wrap gap-2">
                {SAMPLE_DAYS.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`rounded-full border px-3.5 py-1 text-xs font-medium transition-colors ${
                      selectedDay === day
                        ? 'border-[#FF4D2E] bg-[#FF4D2E]/15 text-white'
                        : 'border-white/12 bg-white/[0.04] text-muted-foreground hover:text-white'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {SAMPLE_SHOWTIMES.map((slot) => (
                <Link
                  key={slot.id}
                  to={`/showtimes/${slot.id}/seats`}
                  className="group rounded-xl border border-white/12 bg-white/[0.03] p-4 transition-all hover:border-[#FF4D2E]/60 hover:bg-[#FF4D2E]/8"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-mono text-lg font-bold text-white">
                      <Clock className="size-4 text-[#F59E0B]" />
                      {slot.time}
                    </span>
                    <span className="font-mono text-xs text-amber-300">{slot.basePrice}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Monitor className="size-3.5" />
                      {slot.hall}
                    </span>
                    <span className="text-[#FF4D2E] group-hover:underline">Chọn ghế →</span>
                  </div>
                </Link>
              ))}
            </div>

            <div className="pt-1">
              <Link to="/">
                <Button variant="outline" size="sm" className="border-white/15 bg-white/[0.04]">
                  ← Quay lại danh sách phim
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
