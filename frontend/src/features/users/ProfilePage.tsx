import { useState } from 'react'
import { UserCheck } from 'lucide-react'
import { PageStateNotice } from '@/components/PageStateNotice'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

export function ProfilePage() {
  const [name, setName] = useState('Khách hàng mẫu')
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  return (
    <div className="mx-auto max-w-xl space-y-4 py-2">
      <PageStateNotice
        ownerLabel="FR-04 • Member A"
        description="Trang hồ sơ cá nhân /profile (placeholder F08 — chưa nối GET/PATCH /api/v1/me)."
      />

      <Card className="border-white/10 bg-[#111726]/95">
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-white/10 text-[#FF4D2E]">
              <UserCheck className="size-5" />
            </div>
            <div>
              <CardTitle className="text-lg text-white">Hồ sơ cá nhân</CardTitle>
              <CardDescription>Chỉ chủ tài khoản được sửa thông tin cho phép.</CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="border-white/15 text-slate-200">
            CUSTOMER • ACTIVE
          </Badge>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              setSavedNotice('Placeholder F08: API PATCH /api/v1/me sẽ kết nối sau Phase 1.')
            }}
          >
            <div className="space-y-1.5">
              <label htmlFor="profile-email" className="block text-xs font-medium text-slate-300">
                Email (chỉ đọc)
              </label>
              <Input
                id="profile-email"
                value="customer.demo@cineflow.local"
                disabled
                className="h-10 bg-surface-elevated font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="block text-xs font-medium text-slate-200">
                Họ và tên
              </label>
              <Input
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="h-10 bg-surface-elevated"
                required
              />
            </div>

            {savedNotice && (
              <p className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                {savedNotice}
              </p>
            )}

            <Button
              type="submit"
              className="bg-gradient-to-r from-[#FF4D2E] to-[#F97316] text-white"
            >
              Lưu thay đổi (Placeholder)
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
