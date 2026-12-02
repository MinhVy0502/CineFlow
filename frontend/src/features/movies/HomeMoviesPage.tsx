import { ArrowRight, Clock, Film } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { MoviePosterArtwork, TheaterHeroBackdrop } from '@/components/CinemaArtwork'
import { PageStateNotice } from '@/components/PageStateNotice'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const PLACEHOLDER_MOVIES = [
  {
    id: 'demo',
    title: 'Hành Trình Vô Tận',
    durationMinutes: 145,
    genre: 'Viễn tưởng, Phiêu lưu',
    description:
      'Phi hành đoàn vượt qua vành đai sao để tìm vùng đất mới cho nhân loại giữa cơn bão năng lượng.',
  },
  {
    id: 'demo-2',
    title: 'Nhịp Đập Thành Phố',
    durationMinutes: 118,
    genre: 'Tâm lý, Chính kịch',
    description:
      'Câu chuyện về những người trẻ theo đuổi ước mơ âm nhạc tại một khu phố nhỏ giữa lòng đô thị.',
  },
  {
    id: 'demo-3',
    title: 'Bí Ẩn Đêm Mưa',
    durationMinutes: 126,
    genre: 'Trinh thám, Hồi hộp',
    description:
      'Một vụ mất tích kỳ lạ buộc hai điều tra viên phải lật lại hồ sơ cũ suốt một đêm không ngủ.',
  },
  {
    id: 'demo-4',
    title: 'Mùa Hè Năm Ấy',
    durationMinutes: 105,
    genre: 'Gia đình, Hài hước',
    description:
      'Chuyến đi về quê ngoại bất ngờ gắn kết ba thế hệ qua những kỷ niệm giản dị mà ấm áp.',
  },
] as const

export function HomeMoviesPage() {
  const [searchParams] = useSearchParams()
  const keyword = (searchParams.get('q') ?? '').trim().toLowerCase()

  const visibleMovies = keyword
    ? PLACEHOLDER_MOVIES.filter((movie) => movie.title.toLowerCase().includes(keyword))
    : PLACEHOLDER_MOVIES

  return (
    <div className="space-y-6">
      <PageStateNotice
        ownerLabel="FR-06 • Member A"
        description="Trang chủ danh sách phim (placeholder F08) — dữ liệu minh họa UI, chưa nối GET /api/v1/movies."
      />

      <section className="relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#111726] p-6 md:p-8">
        <TheaterHeroBackdrop />
        <div className="relative z-10 max-w-xl space-y-3">
          <Badge className="bg-gradient-to-r from-[#FF4D2E] to-[#F97316] text-white">
            Đang chiếu tại CineFlow
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-white md:text-4xl">
            Trải nghiệm đặt vé nhanh, chọn ghế trực quan
          </h1>
          <p className="text-sm text-slate-300">
            Xem lịch chiếu theo ngày, giữ ghế tối đa 5 phút (tối đa 8 chỗ ngồi) và nhận mã Booking
            Code ngay sau thanh toán mô phỏng.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link to="/movies/demo">
              <Button className="gap-2 rounded-xl bg-gradient-to-r from-[#FF4D2E] to-[#F97316] text-white">
                <span>Xem chi tiết phim mẫu</span>
                <ArrowRight className="size-4" />
              </Button>
            </Link>
            <Link to="/showtimes/demo/seats">
              <Button
                variant="outline"
                className="rounded-xl border-white/15 bg-white/[0.05] text-slate-200 hover:bg-white/10"
              >
                Vào thẳng sơ đồ ghế
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Film className="size-4 text-[#FF4D2E]" />
            <span>Phim đang công bố (minh họa)</span>
          </h2>
          {keyword && (
            <span className="text-xs text-muted-foreground">
              Đang lọc theo từ khóa: <strong className="text-white">{keyword}</strong>
            </span>
          )}
        </div>

        {visibleMovies.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-card/50 p-10 text-center">
            <p className="text-sm font-medium text-white">Không tìm thấy phim phù hợp.</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Thử xóa từ khóa ở thanh tìm kiếm phía trên để xem toàn bộ danh sách mẫu.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {visibleMovies.map((movie) => (
              <article
                key={movie.id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#111726]/90 p-3.5 transition-colors hover:border-[#FF4D2E]/45"
              >
                <div className="space-y-3">
                  <MoviePosterArtwork title={movie.title.toUpperCase()} />
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-white">{movie.title}</h3>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="size-3.5" />
                      <span>{movie.durationMinutes} phút</span>
                      <span>•</span>
                      <span className="truncate">{movie.genre}</span>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {movie.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <Link to={`/movies/${movie.id}`} className="flex-1">
                    <Button
                      size="sm"
                      className="w-full rounded-lg bg-gradient-to-r from-[#FF4D2E] to-[#F97316] text-xs font-semibold text-white"
                    >
                      Chọn suất chiếu
                    </Button>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
