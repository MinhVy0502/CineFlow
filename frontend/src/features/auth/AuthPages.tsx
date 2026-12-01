import { useState } from 'react'
import { Lock, Mail, User } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageStateNotice } from '@/components/PageStateNotice'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

export function LoginPage() {
  const [notice, setNotice] = useState<string | null>(null)

  return (
    <div className="mx-auto max-w-md space-y-4 py-4">
      <PageStateNotice
        ownerLabel="FR-02 & FR-03 • Member A"
        description="Form đăng nhập placeholder (chưa nối POST /api/v1/auth/login và Google OAuth)."
      />

      <Card className="border-white/10 bg-[#111726]/95">
        <CardHeader>
          <CardTitle className="text-xl text-white">Đăng nhập CineFlow</CardTitle>
          <CardDescription>
            Đăng nhập bằng Email/Mật khẩu hoặc Google Login (Authorization Code + PKCE).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              setNotice('Placeholder F08: API đăng nhập sẽ triển khai ở module Auth sau Phase 1.')
            }}
          >
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-200">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="login-email"
                  type="email"
                  placeholder="khachhang@example.com"
                  className="h-10 bg-surface-elevated pl-9"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-xs font-medium text-slate-200">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="login-password"
                  type="password"
                  placeholder="••••••••"
                  className="h-10 bg-surface-elevated pl-9"
                  required
                />
              </div>
            </div>

            {notice && (
              <p className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                {notice}
              </p>
            )}

            <Button
              type="submit"
              className="h-10 w-full bg-gradient-to-r from-[#FF4D2E] to-[#F97316] font-semibold text-white"
            >
              Đăng nhập
            </Button>
          </form>

          <div className="relative py-1 text-center text-xs text-muted-foreground">
            <span className="bg-[#111726] px-2">hoặc</span>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() =>
              setNotice('Google Login (F14 P1): chờ cấu hình OAuth Client ID/Secret ở Backend.')
            }
            className="h-10 w-full gap-2 border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/10"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
              <path
                fill="#4285F4"
                d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.2c1.9-1.8 3.1-4.4 3.1-7.5Z"
              />
              <path
                fill="#34A853"
                d="M12 22c2.7 0 5-.9 6.7-2.4l-3.2-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.9v2.7A10 10 0 0 0 12 22Z"
              />
              <path
                fill="#FBBC05"
                d="M6.2 13.7A6 6 0 0 1 5.9 12c0-.6.1-1.2.3-1.7V7.6H2.9A10 10 0 0 0 2 12c0 1.6.4 3.1.9 4.4l3.3-2.7Z"
              />
              <path
                fill="#EA4335"
                d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.9A10 10 0 0 0 2.9 7.6l3.3 2.7C7 7.8 9.3 6 12 6Z"
              />
            </svg>
            <span>Tiếp tục với Google</span>
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="font-medium text-[#FF4D2E] hover:underline">
              Đăng ký ngay
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

export function RegisterPage() {
  const [notice, setNotice] = useState<string | null>(null)

  return (
    <div className="mx-auto max-w-md space-y-4 py-4">
      <PageStateNotice
        ownerLabel="FR-01 • Member A"
        description="Form đăng ký tài khoản Customer placeholder (chưa nối POST /api/v1/auth/register)."
      />

      <Card className="border-white/10 bg-[#111726]/95">
        <CardHeader>
          <CardTitle className="text-xl text-white">Đăng ký tài khoản</CardTitle>
          <CardDescription>
            Tạo tài khoản khách hàng (`CUSTOMER`) để giữ ghế và theo dõi lịch sử vé.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              setNotice('Placeholder F08: API đăng ký sẽ triển khai ở module Auth sau Phase 1.')
            }}
          >
            <div className="space-y-1.5">
              <label htmlFor="register-name" className="block text-xs font-medium text-slate-200">
                Họ và tên
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="register-name"
                  type="text"
                  placeholder="Nguyễn Văn A"
                  className="h-10 bg-surface-elevated pl-9"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-email" className="block text-xs font-medium text-slate-200">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="register-email"
                  type="email"
                  placeholder="khachhang@example.com"
                  className="h-10 bg-surface-elevated pl-9"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="register-password"
                className="block text-xs font-medium text-slate-200"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="register-password"
                  type="password"
                  placeholder="Tối thiểu 8 ký tự"
                  className="h-10 bg-surface-elevated pl-9"
                  required
                />
              </div>
            </div>

            {notice && (
              <p className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                {notice}
              </p>
            )}

            <Button
              type="submit"
              className="h-10 w-full bg-gradient-to-r from-[#FF4D2E] to-[#F97316] font-semibold text-white"
            >
              Tạo tài khoản Customer
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground">
            Đã có tài khoản?{' '}
            <Link to="/login" className="font-medium text-[#FF4D2E] hover:underline">
              Đăng nhập
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
