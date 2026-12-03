import { Link } from 'react-router-dom'
import { PageStateNotice } from '@/components/PageStateNotice'
import { Button } from '@/components/ui/button'
import { BackendHealthCard } from '@/features/health/BackendHealthCard'

export function SystemHealthPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageStateNotice
        ownerLabel="F13 • Member A"
        description="Màn hình kiểm tra kết nối trực tiếp tới Backend (/api/v1/health/live & /api/v1/health/ready) bằng API client dùng chung và TanStack Query."
      />

      <BackendHealthCard />

      <div className="flex flex-wrap gap-2">
        <Link to="/">
          <Button variant="outline" size="sm" className="text-xs">
            ← Về trang chủ phim
          </Button>
        </Link>
        <Link to="/admin">
          <Button variant="outline" size="sm" className="text-xs">
            Xem widget tại Admin Dashboard
          </Button>
        </Link>
      </div>
    </div>
  )
}
