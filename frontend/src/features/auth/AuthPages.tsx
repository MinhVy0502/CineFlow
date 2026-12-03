import { useState } from 'react'
import { AlertCircle, Loader2, Lock, Mail, User } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ApiClientError, getApiErrorSummary } from '@/lib/api-client'
import { useAuth } from './auth-context'

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Địa chỉ email không hợp lệ.'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
})

const registerSchema = z.object({
  fullName: z.string().trim().min(1, 'Vui lòng nhập họ và tên.'),
  email: z.string().trim().toLowerCase().email('Địa chỉ email không hợp lệ.'),
  password: z.string().min(8, 'Mật khẩu phải có tối thiểu 8 ký tự.'),
})

function resolvePostLoginRoute(role: 'CUSTOMER' | 'ADMIN', requestedFrom?: string): string {
  if (role === 'ADMIN') {
    return requestedFrom && requestedFrom.startsWith('/admin') ? requestedFrom : '/admin'
  }
  if (
    requestedFrom &&
    !requestedFrom.startsWith('/admin') &&
    !requestedFrom.startsWith('/login') &&
    !requestedFrom.startsWith('/register')
  ) {
    return requestedFrom
  }
  return '/'
}

export function LoginPage() {
  const { user, isBootstrapping, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const requestedFrom = (location.state as { from?: string } | null)?.from

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isBootstrapping && user) {
    return <Navigate to={resolvePostLoginRoute(user.role, requestedFrom)} replace />
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)
    setInfoMessage(null)

    const parsed = loginSchema.safeParse({ email, password })
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? 'Thông tin đăng nhập chưa hợp lệ.')
      return
    }

    setIsSubmitting(true)
    try {
      const loggedInUser = await login(parsed.data)
      navigate(resolvePostLoginRoute(loggedInUser.role, requestedFrom), { replace: true })
    } catch (error) {
      if (error instanceof ApiClientError && error.code === 'ACCOUNT_INACTIVE') {
        setErrorMessage('Tài khoản của bạn đang bị khóa. Vui lòng liên hệ quản trị viên.')
      } else {
        setErrorMessage(getApiErrorSummary(error).message || 'Đăng nhập không thành công.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4 py-4">
      <Card className="border-white/10 bg-[#111726]/95">
        <CardHeader>
          <CardTitle className="text-xl text-white">Đăng nhập CineFlow</CardTitle>
          <CardDescription>
            Đăng nhập bằng Email/Mật khẩu để đặt vé hoặc truy cập hệ thống theo quyền tài khoản.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-200">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="khachhang@example.com"
                  className="h-10 bg-surface-elevated pl-9"
                  disabled={isSubmitting}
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
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  className="h-10 bg-surface-elevated pl-9"
                  disabled={isSubmitting}
                  required
                />
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-200"
              >
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {infoMessage && (
              <p className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                {infoMessage}
              </p>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-10 w-full gap-2 bg-gradient-to-r from-[#FF4D2E] to-[#F97316] font-semibold text-white"
            >
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              <span>{isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
            </Button>
          </form>

          <div className="relative py-1 text-center text-xs text-muted-foreground">
            <span className="bg-[#111726] px-2">hoặc</span>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() =>
              setInfoMessage('Đăng nhập Google OAuth (FR-03) sẽ được kích hoạt ở tác vụ tiếp theo.')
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
  const { user, isBootstrapping, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const requestedFrom = (location.state as { from?: string } | null)?.from

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isBootstrapping && user) {
    return <Navigate to={resolvePostLoginRoute(user.role, requestedFrom)} replace />
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)

    const parsed = registerSchema.safeParse({ fullName, email, password })
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? 'Thông tin đăng ký chưa hợp lệ.')
      return
    }

    setIsSubmitting(true)
    try {
      const createdUser = await register(parsed.data)
      navigate(resolvePostLoginRoute(createdUser.role, requestedFrom), { replace: true })
    } catch (error) {
      if (error instanceof ApiClientError && error.code === 'EMAIL_EXISTS') {
        setErrorMessage('Email này đã được đăng ký. Vui lòng đăng nhập hoặc chọn email khác.')
      } else {
        setErrorMessage(getApiErrorSummary(error).message || 'Đăng ký tài khoản không thành công.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4 py-4">
      <Card className="border-white/10 bg-[#111726]/95">
        <CardHeader>
          <CardTitle className="text-xl text-white">Đăng ký tài khoản</CardTitle>
          <CardDescription>
            Tạo tài khoản khách hàng (`CUSTOMER`) để giữ ghế và theo dõi lịch sử vé.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
            <div className="space-y-1.5">
              <label htmlFor="register-name" className="block text-xs font-medium text-slate-200">
                Họ và tên
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Nguyễn Văn An"
                  className="h-10 bg-surface-elevated pl-9"
                  disabled={isSubmitting}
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
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="khachhang@example.com"
                  className="h-10 bg-surface-elevated pl-9"
                  disabled={isSubmitting}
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
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Tối thiểu 8 ký tự"
                  className="h-10 bg-surface-elevated pl-9"
                  disabled={isSubmitting}
                  required
                />
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-200"
              >
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-10 w-full gap-2 bg-gradient-to-r from-[#FF4D2E] to-[#F97316] font-semibold text-white"
            >
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              <span>{isSubmitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản Customer'}</span>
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
