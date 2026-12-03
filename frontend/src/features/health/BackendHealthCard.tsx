import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Loader2,
  RefreshCw,
  ServerOff,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { fetchHealthLive, fetchHealthReady } from '@/features/health/health-api'
import { getApiErrorSummary } from '@/lib/api-client'
import { env } from '@/lib/env'

function formatCheckedAt(timestamp: number): string {
  if (!timestamp) return 'Chưa có'
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'medium',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(timestamp))
}

export function BackendHealthCard() {
  const readyQuery = useQuery({
    queryKey: ['system', 'health', 'ready'],
    queryFn: fetchHealthReady,
    retry: false,
    staleTime: 0,
  })

  const liveQuery = useQuery({
    queryKey: ['system', 'health', 'live'],
    queryFn: fetchHealthLive,
    retry: false,
    staleTime: 0,
  })

  const isChecking = readyQuery.isFetching || liveQuery.isFetching
  const readyError = readyQuery.isError ? getApiErrorSummary(readyQuery.error) : null
  const liveError = liveQuery.isError ? getApiErrorSummary(liveQuery.error) : null

  function handleRecheck() {
    void readyQuery.refetch()
    void liveQuery.refetch()
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="size-4 text-primary" />
              <span>Kiểm tra kết nối Backend & PostgreSQL (F13)</span>
            </CardTitle>
            {isChecking ? (
              <Badge variant="outline" className="gap-1">
                <Loader2 className="size-3 animate-spin" />
                <span>Đang kiểm tra</span>
              </Badge>
            ) : readyQuery.isSuccess ? (
              <Badge className="bg-emerald-500/20 text-emerald-700 [.theme-customer_&]:text-emerald-300">
                200 OK • Sẵn sàng
              </Badge>
            ) : readyError?.isNetworkError ? (
              <Badge variant="destructive">Mất kết nối Backend</Badge>
            ) : (
              <Badge variant="destructive">
                {readyError?.status ?? 503} • {readyError?.code ?? 'SERVICE_UNAVAILABLE'}
              </Badge>
            )}
          </div>
          <CardDescription className="text-xs">
            Gọi thật <span className="font-mono">{env.VITE_API_BASE_URL}/health/ready</span> và{' '}
            <span className="font-mono">/health/live</span> qua{' '}
            <span className="font-mono">apiRequest</span> (kèm{' '}
            <span className="font-mono">credentials: &quot;include&quot;</span>).
          </CardDescription>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleRecheck}
          disabled={isChecking}
          className="shrink-0 gap-1.5 text-xs"
        >
          <RefreshCw className={`size-3.5 ${isChecking ? 'animate-spin' : ''}`} />
          <span>Kiểm tra lại</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-3 text-xs">
        {isChecking && !readyQuery.data && !readyError ? (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/40 p-3.5 text-muted-foreground"
          >
            <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
            <span>Đang gửi yêu cầu tới Backend API...</span>
          </div>
        ) : null}

        {readyQuery.isSuccess ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
            <div className="space-y-1">
              <p className="font-semibold text-foreground">
                Backend & PostgreSQL đang hoạt động bình thường
              </p>
              <p className="font-mono text-[11px] text-muted-foreground">
                status={readyQuery.data.status} • database={readyQuery.data.database}
              </p>
            </div>
          </div>
        ) : null}

        {readyError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5"
          >
            {readyError.isNetworkError ? (
              <ServerOff className="mt-0.5 size-4 shrink-0 text-destructive" />
            ) : (
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
            )}
            <div className="space-y-1">
              <p className="font-semibold text-foreground">{readyError.message}</p>
              <p className="font-mono text-[11px] text-muted-foreground">
                code={readyError.code}
                {readyError.status ? ` • HTTP ${readyError.status}` : ''}
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid gap-2.5 rounded-xl border border-border bg-muted/30 p-3 sm:grid-cols-3">
          <div>
            <p className="text-[11px] text-muted-foreground">API Process (/health/live)</p>
            <p className="mt-0.5 font-mono font-medium text-foreground">
              {liveQuery.isSuccess
                ? `200 (${liveQuery.data.status})`
                : liveError
                  ? liveError.code
                  : 'Đang kiểm tra...'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">PostgreSQL (/health/ready)</p>
            <p className="mt-0.5 flex items-center gap-1 font-mono font-medium text-foreground">
              <Database className="size-3 text-muted-foreground" />
              <span>
                {readyQuery.isSuccess
                  ? `200 (${readyQuery.data.database})`
                  : readyError
                    ? `${readyError.status ?? 'OFFLINE'} (${readyError.code})`
                    : 'Đang kiểm tra...'}
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Lần kiểm tra gần nhất (VN)</p>
            <p className="mt-0.5 font-mono text-foreground">
              {formatCheckedAt(Math.max(readyQuery.dataUpdatedAt, readyQuery.errorUpdatedAt))}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
