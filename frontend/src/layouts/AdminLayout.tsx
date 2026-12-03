import { useEffect, useRef, useState } from 'react'
import {
  Armchair,
  ArrowLeft,
  BarChart3,
  CalendarClock,
  Film,
  LayoutDashboard,
  LogOut,
  Menu,
  Ticket,
  Users,
  X,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CineFlowLogo } from '@/components/CineFlowLogo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'

const ADMIN_NAV_ITEMS = [
  { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/admin/movies', label: 'Quản lý Phim', icon: Film, end: false },
  { to: '/admin/halls', label: 'Phòng & Ghế', icon: Armchair, end: false },
  { to: '/admin/showtimes', label: 'Suất chiếu & Giá', icon: CalendarClock, end: false },
  { to: '/admin/users', label: 'Tài khoản', icon: Users, end: false },
  { to: '/admin/bookings', label: 'Quản lý Booking', icon: Ticket, end: false },
  { to: '/admin/revenue', label: 'Doanh thu mô phỏng', icon: BarChart3, end: false },
] as const

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  function openMobileDrawer() {
    setSidebarOpen(true)
    requestAnimationFrame(() => closeButtonRef.current?.focus())
  }

  function closeMobileDrawer(restoreFocus = false) {
    setSidebarOpen(false)
    if (restoreFocus) {
      requestAnimationFrame(() => menuButtonRef.current?.focus())
    }
  }

  useEffect(() => {
    if (!sidebarOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeMobileDrawer(true)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [sidebarOpen])

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  const activeNav =
    ADMIN_NAV_ITEMS.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
    ) ?? ADMIN_NAV_ITEMS[0]

  return (
    <div className="theme-admin min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        {sidebarOpen && (
          <div
            aria-hidden="true"
            onClick={() => closeMobileDrawer(true)}
            className="fixed inset-0 z-30 bg-slate-900/35 lg:hidden"
          />
        )}

        <aside
          id="admin-navigation-drawer"
          aria-label="Thanh bên quản trị"
          className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 flex-col border-r border-border bg-sidebar text-sidebar-foreground transition-transform lg:static lg:flex lg:translate-x-0 ${
            sidebarOpen ? 'flex translate-x-0' : 'hidden -translate-x-full'
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-border px-4">
            <Link to="/admin" onClick={() => closeMobileDrawer(false)}>
              <CineFlowLogo theme="admin" subtitle="Admin Portal" />
            </Link>
            <Button
              ref={closeButtonRef}
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Đóng thanh điều hướng"
              onClick={() => closeMobileDrawer(true)}
              className="lg:hidden"
            >
              <X className="size-4" />
            </Button>
          </div>

          <nav className="flex-1 space-y-1 p-3" aria-label="Điều hướng quản trị">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => closeMobileDrawer(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                      isActive
                        ? 'bg-primary font-semibold text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`
                  }
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          <div className="space-y-2 border-t border-border p-3">
            <Link to="/" onClick={() => closeMobileDrawer(false)} className="block">
              <Button
                type="button"
                variant="outline"
                className="w-full justify-start gap-2 text-xs"
              >
                <ArrowLeft className="size-3.5" />
                <span>Về giao diện Khách hàng</span>
              </Button>
            </Link>
            <Button
              type="button"
              variant="ghost"
              onClick={() => void handleLogout()}
              className="w-full justify-start gap-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut className="size-3.5" />
              <span>Đăng xuất</span>
            </Button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 items-center justify-between gap-3 border-b border-border bg-card px-4 md:px-6">
            <div className="flex items-center gap-3">
              <Button
                ref={menuButtonRef}
                type="button"
                variant="outline"
                size="icon"
                aria-label="Mở menu quản trị"
                aria-expanded={sidebarOpen}
                aria-controls="admin-navigation-drawer"
                onClick={openMobileDrawer}
                className="lg:hidden"
              >
                <Menu className="size-4" />
              </Button>
              <div>
                <h1 className="text-base font-semibold text-foreground">{activeNav.label}</h1>
                <p className="text-[11px] text-muted-foreground">
                  Khu vực quản trị • Light Theme (`.theme-admin`)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {user && (
                <Badge variant="outline" className="hidden sm:inline-flex">
                  {user.fullName} ({user.role})
                </Badge>
              )}
              <Link to="/">
                <Button type="button" size="sm" variant="secondary" className="text-xs">
                  Xem trang Khách
                </Button>
              </Link>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void handleLogout()}
                className="gap-1.5 text-xs"
              >
                <LogOut className="size-3.5" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </Button>
            </div>
          </header>

          <main className="flex-1 p-4 md:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
