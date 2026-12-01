import type { ReactNode } from 'react'
import { Search, User } from 'lucide-react'
import { CineFlowLogo } from '@/components/CineFlowLogo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface FoundationLayoutProps {
  children: ReactNode
  searchQuery?: string
  onSearchChange?: (value: string) => void
}

export function FoundationLayout({
  children,
  searchQuery = '',
  onSearchChange,
}: FoundationLayoutProps) {
  return (
    <div className="theme-customer relative min-h-screen overflow-x-hidden bg-[#070B14] text-foreground">
      {/* Subtle cinema ambient backdrop glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_15%_12%,rgba(255,77,46,0.14),transparent_38%),radial-gradient(circle_at_82%_18%,rgba(245,158,11,0.10),transparent_34%),radial-gradient(circle_at_50%_95%,rgba(37,99,235,0.08),transparent_45%)]"
      />

      <div className="relative mx-auto max-w-[1400px] px-3 py-4 sm:px-5 lg:py-6">
        <div className="overflow-hidden rounded-[26px] border border-white/10 bg-[#0B101D]/92 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl">
          <header className="border-b border-white/10 bg-[#0F1524]/85 px-4 py-3.5 md:px-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <CineFlowLogo />

              <nav
                className="flex flex-wrap items-center gap-2"
                aria-label="Điều hướng chính CineFlow"
              >
                <span className="cursor-default rounded-full border border-white/12 bg-white/[0.04] px-5 py-1.5 text-xs font-medium text-muted-foreground">
                  Phim
                </span>
                <span className="cursor-default rounded-full border border-[#FF4D2E]/50 bg-[#FF4D2E]/12 px-5 py-1.5 text-xs font-semibold text-white shadow-[0_0_16px_rgba(255,77,46,0.2)]">
                  Đặt vé & Chọn ghế
                </span>
                <span className="cursor-default rounded-full border border-white/12 bg-white/[0.04] px-5 py-1.5 text-xs font-medium text-muted-foreground">
                  Vé của tôi
                </span>
              </nav>

              <div className="flex items-center gap-2.5">
                <div className="relative hidden sm:block">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => onSearchChange?.(event.target.value)}
                    aria-label="Tìm kiếm phim"
                    placeholder="Tìm kiếm phim..."
                    className="h-9 w-52 rounded-full border-white/12 bg-white/[0.05] pl-9 text-xs text-foreground placeholder:text-muted-foreground/80"
                  />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 gap-2 rounded-full border-white/15 bg-white/[0.06] px-3.5 text-xs text-foreground hover:bg-white/10"
                >
                  <span className="flex size-5 items-center justify-center rounded-full bg-gradient-to-br from-[#FF4D2E] to-[#F97316] text-white">
                    <User className="size-3" />
                  </span>
                  <span>Đăng nhập</span>
                </Button>
              </div>
            </div>
          </header>

          <main className="p-4 md:p-5">{children}</main>
        </div>
      </div>
    </div>
  )
}
