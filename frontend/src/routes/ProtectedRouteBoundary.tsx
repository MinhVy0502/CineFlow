import { ShieldAlert } from 'lucide-react'
import { Outlet } from 'react-router-dom'

interface ProtectedRouteBoundaryProps {
  requiredRole: 'AUTH' | 'CUSTOMER' | 'ADMIN'
}

/**
 * Placeholder route guard cho Phase 1 (F08).
 * Lưu ý bảo mật: phân quyền thật sự luôn được kiểm tra tại Backend JWT middleware;
 * component này chỉ làm ranh giới cấu trúc UX ở Frontend và chưa khóa điều hướng khi chưa có Auth.
 */
export function ProtectedRouteBoundary({ requiredRole }: ProtectedRouteBoundaryProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-lg border border-border/80 bg-muted/35 px-3 py-1.5 text-[11px] text-muted-foreground">
        <ShieldAlert className="size-3.5 shrink-0 text-amber-500" />
        <span>
          Route boundary placeholder (yêu cầu quyền{' '}
          <strong className="font-mono">{requiredRole}</strong>) — chưa bật chặn đăng nhập ở F08;
          quyền thật do Backend kiểm tra.
        </span>
      </div>
      <Outlet />
    </div>
  )
}
