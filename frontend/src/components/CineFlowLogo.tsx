import { Clapperboard } from 'lucide-react'

export function CineFlowLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#FF4D2E] to-[#F97316] text-white shadow-sm">
        <Clapperboard className="size-5" />
      </div>
      <div className="leading-tight">
        <span className="block text-base font-bold tracking-tight text-foreground">CineFlow</span>
        <span className="block text-[11px] text-muted-foreground">Đặt vé xem phim</span>
      </div>
    </div>
  )
}
