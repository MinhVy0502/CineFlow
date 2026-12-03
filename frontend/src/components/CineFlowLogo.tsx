import { Clapperboard } from 'lucide-react'

interface CineFlowLogoProps {
  theme?: 'customer' | 'admin'
  subtitle?: string
}

export function CineFlowLogo({
  theme = 'customer',
  subtitle = 'Đặt vé xem phim',
}: CineFlowLogoProps) {
  const isAdmin = theme === 'admin'

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`flex size-9 items-center justify-center rounded-lg text-white shadow-sm ${
          isAdmin
            ? 'bg-gradient-to-br from-[#2563EB] to-[#1D4ED8]'
            : 'bg-gradient-to-br from-[#FF4D2E] to-[#F97316]'
        }`}
      >
        <Clapperboard className="size-5" />
      </div>
      <div className="leading-tight">
        <span className="block text-base font-bold tracking-tight text-foreground">CineFlow</span>
        <span className="block text-[11px] text-muted-foreground">{subtitle}</span>
      </div>
    </div>
  )
}
