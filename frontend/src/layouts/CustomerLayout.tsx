import { useState } from 'react'
import { Menu, Search, Shield, User, X } from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { CineFlowLogo } from '@/components/CineFlowLogo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const CUSTOMER_NAV_ITEMS = [
  { to: '/', label: 'Phim', end: true },
  { to: '/showtimes/demo/seats', label: 'Chọn ghế mẫu', end: false },
  { to: '/bookings', label: 'Vé của tôi', end: false },
  { to: '/profile', label: 'Hồ sơ', end: false },
] as const

export function CustomerLayout() {
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navigate = useNavigate()

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = searchQuery.trim()
    navigate(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : '/')
    setMobileMenuOpen(false)
  }

  return (
    <div className="theme-customer relative min-h-screen overflow-x-hidden bg-[#070B14] text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_15%_12%,rgba(255,77,46,0.14),transparent_38%),radial-gradient(circle_at_82%_18%,rgba(245,158,11,0.10),transparent_34%),radial-gradient(circle_at_50%_95%,rgba(37,99,235,0.08),transparent_45%)]"
      />

      <div className="relative mx-auto flex min-h-screen max-w-[1400px] flex-col px-3 py-4 sm:px-5 lg:py-6">
        <div className="flex flex-1 flex-col overflow-hidden rounded-[26px] border border-white/10 bg-[#0B101D]/92 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl">
          <header className="border-b border-white/10 bg-[#0F1524]/85 px-4 py-3.5 md:px-6">
            <div className="flex items-center justify-between gap-4">
              <Link to="/" className="shrink-0">
                <CineFlowLogo />
              </Link>

              <nav
                className="hidden items-center gap-2 md:flex"
                aria-label="Điều hướng chính khách hàng"
              >
                {CUSTOMER_NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                        isActive
                          ? 'border-[#FF4D2E]/60 bg-[#FF4D2E]/15 font-semibold text-white shadow-[0_0_16px_rgba(255,77,46,0.2)]'
                          : 'border-white/12 bg-white/[0.04] text-muted-foreground hover:text-white'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>

              <div className="hidden items-center gap-2.5 md:flex">
                <form onSubmit={handleSearchSubmit} className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    aria-label="Tìm kiếm phim"
                    placeholder="Tìm kiếm phim..."
                    className="h-9 w-48 rounded-full border-white/12 bg-white/[0.05] pl-9 text-xs text-foreground placeholder:text-muted-foreground/80 lg:w-52"
                  />
                </form>

                <Link to="/admin">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-9 gap-1.5 rounded-full border-white/15 bg-white/[0.04] px-3 text-xs text-slate-200 hover:bg-white/10"
                  >
                    <Shield className="size-3.5 text-blue-400" />
                    <span>Admin</span>
                  </Button>
                </Link>

                <Link to="/login">
                  <Button
                    type="button"
                    size="sm"
                    className="h-9 gap-2 rounded-full bg-gradient-to-r from-[#FF4D2E] to-[#F97316] px-4 text-xs font-semibold text-white hover:opacity-90"
                  >
                    <User className="size-3.5" />
                    <span>Đăng nhập</span>
                  </Button>
                </Link>
              </div>

              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Mở menu điều hướng"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="border-white/15 bg-white/[0.04] text-foreground md:hidden"
              >
                {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
              </Button>
            </div>

            {mobileMenuOpen && (
              <div className="mt-3 space-y-3 border-t border-white/10 pt-3 md:hidden">
                <form onSubmit={handleSearchSubmit} className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    aria-label="Tìm kiếm phim"
                    placeholder="Tìm kiếm phim..."
                    className="h-9 w-full rounded-full border-white/12 bg-white/[0.05] pl-9 text-xs"
                  />
                </form>
                <div className="flex flex-wrap gap-2">
                  {CUSTOMER_NAV_ITEMS.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `rounded-full border px-3.5 py-1.5 text-xs ${
                          isActive
                            ? 'border-[#FF4D2E]/60 bg-[#FF4D2E]/15 font-semibold text-white'
                            : 'border-white/12 bg-white/[0.04] text-muted-foreground'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                  <NavLink
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-full border border-blue-400/35 bg-blue-500/10 px-3.5 py-1.5 text-xs text-blue-300"
                  >
                    Admin Portal
                  </NavLink>
                  <NavLink
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-full bg-gradient-to-r from-[#FF4D2E] to-[#F97316] px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    Đăng nhập
                  </NavLink>
                </div>
              </div>
            )}
          </header>

          <main className="flex-1 p-4 md:p-5">
            <Outlet />
          </main>

          <footer className="border-t border-white/10 bg-[#0D1322]/90 px-4 py-4 text-xs text-muted-foreground md:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-semibold text-slate-200">CineFlow</span> — 1 rạp nhiều phòng
                chiếu • Tiền tệ VND • Múi giờ Asia/Ho_Chi_Minh
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Link to="/" className="hover:text-white">
                  Phim
                </Link>
                <Link to="/bookings" className="hover:text-white">
                  Vé của tôi
                </Link>
                <Link to="/register" className="hover:text-white">
                  Đăng ký
                </Link>
                <Link to="/system/health" className="hover:text-white">
                  Trạng thái hệ thống
                </Link>
                <Link to="/admin" className="text-blue-400 hover:underline">
                  Chuyển sang Admin Portal (Light)
                </Link>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  )
}
