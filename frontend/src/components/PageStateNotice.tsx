import { Info } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface PageStateNoticeProps {
  taskCode?: string
  ownerLabel: string
  description: string
}

export function PageStateNotice({
  taskCode = 'F08 Placeholder',
  ownerLabel,
  description,
}: PageStateNoticeProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card/80 px-4 py-2.5 text-xs">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Info className="size-4 shrink-0 text-primary" />
        <span>{description}</span>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="outline">{taskCode}</Badge>
        <Badge variant="secondary">{ownerLabel}</Badge>
      </div>
    </div>
  )
}
