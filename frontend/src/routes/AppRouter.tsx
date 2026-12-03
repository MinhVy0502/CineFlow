import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  AdminHallsPage,
  AdminMoviesPage,
  AdminShowtimesPage,
  AdminUsersPage,
} from '@/features/admin/AdminCatalogPages'
import { AdminDashboardPage } from '@/features/admin/AdminDashboardPage'
import { AdminBookingsPage, AdminRevenuePage } from '@/features/admin/AdminOperationsPages'
import { LoginPage, RegisterPage } from '@/features/auth/AuthPages'
import { CheckoutPage } from '@/features/booking/CheckoutPage'
import { SeatSelectionPage } from '@/features/booking/SeatSelectionPage'
import { SystemHealthPage } from '@/features/health/SystemHealthPage'
import { HomeMoviesPage } from '@/features/movies/HomeMoviesPage'
import { MovieDetailPage } from '@/features/movies/MovieDetailPage'
import { BookingDetailPage, BookingsListPage } from '@/features/tickets/TicketPages'
import { ProfilePage } from '@/features/users/ProfilePage'
import { AdminLayout } from '@/layouts/AdminLayout'
import { CustomerLayout } from '@/layouts/CustomerLayout'
import { ProtectedRouteBoundary } from '@/routes/ProtectedRouteBoundary'

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-white/10 bg-[#111726]/90 p-8 text-center">
      <h1 className="text-2xl font-bold text-white">Không tìm thấy trang (404)</h1>
      <p className="text-xs text-muted-foreground">
        Đường dẫn bạn truy cập không nằm trong sơ đồ route của CineFlow.
      </p>
      <div className="flex justify-center gap-2">
        <Link to="/">
          <Button className="bg-gradient-to-r from-[#FF4D2E] to-[#F97316] text-white">
            Về trang chủ
          </Button>
        </Link>
        <Link to="/admin">
          <Button variant="outline" className="border-white/15 bg-white/[0.04]">
            Admin Portal
          </Button>
        </Link>
      </div>
    </div>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Customer Portal — Dark Cinematic Theme */}
        <Route element={<CustomerLayout />}>
          <Route path="/" element={<HomeMoviesPage />} />
          <Route path="/movies/:id" element={<MovieDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/showtimes/:id/seats" element={<SeatSelectionPage />} />
          <Route path="/system/health" element={<SystemHealthPage />} />

          <Route element={<ProtectedRouteBoundary requiredRole="CUSTOMER" />}>
            <Route path="/checkout/:bookingId" element={<CheckoutPage />} />
            <Route path="/bookings" element={<BookingsListPage />} />
            <Route path="/bookings/:id" element={<BookingDetailPage />} />
          </Route>

          <Route element={<ProtectedRouteBoundary requiredRole="AUTH" />}>
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Admin Portal — Light Theme */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route element={<ProtectedRouteBoundary requiredRole="ADMIN" />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="movies" element={<AdminMoviesPage />} />
            <Route path="halls" element={<AdminHallsPage />} />
            <Route path="showtimes" element={<AdminShowtimesPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="bookings" element={<AdminBookingsPage />} />
            <Route path="revenue" element={<AdminRevenuePage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
