import { Loader2, ShieldAlert } from 'lucide-react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'

interface ProtectedRouteBoundaryProps {
  requiredRole: 'AUTH' | 'CUSTOMER' | 'ADMIN'
}

export function ProtectedRouteBoundary({ requiredRole }: ProtectedRouteBoundaryProps) {
  const { user, isBootstrapping } = useAuth()
  const location = useLocation()

  if (isBootstrapping) {
    return (
      <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
        <Loader2 className="size-6 animate-spin text-[#FF4D2E]" />
        <p>Đang xác thực phiên đăng nhập...</p>
      </div>
    )
  }

  if (!user) {
    const returnTo = `${location.pathname}${location.search}`
    return <Navigate to="/login" replace state={{ from: returnTo }} />
  }

  if (requiredRole === 'ADMIN' && user.role !== 'ADMIN') {
    return (
      <Navigate
        to="/"
        replace
        state={{
          authMessage: 'Tài khoản khách hàng không có quyền truy cập khu vực quản trị.',
        }}
      />
    )
  }

  if (requiredRole === 'CUSTOMER' && user.role !== 'CUSTOMER') {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-white/10 bg-[#111726]/95 p-6 text-center">
        <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-amber-500/15 text-amber-400">
          <ShieldAlert className="size-5" />
        </div>
        <h2 className="text-lg font-semibold text-white">Khu vực dành cho Khách hàng</h2>
        <p className="text-xs text-muted-foreground">
          Bạn đang đăng nhập bằng tài khoản Quản trị viên (ADMIN). Vui lòng dùng tài khoản Khách
          hàng nếu muốn đặt vé và thanh toán.
        </p>
        <div className="flex justify-center gap-2">
          <Link to="/admin">
            <Button className="bg-blue-600 text-white hover:bg-blue-700">Về Admin Portal</Button>
          </Link>
          <Link to="/">
            <Button variant="outline" className="border-white/15 bg-white/[0.04]">
              Trang chủ
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return <Outlet />
}
