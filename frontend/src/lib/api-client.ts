import { z } from 'zod'
import { env } from '@/lib/env'

const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
})

export class ApiClientError extends Error {
  readonly status: number
  readonly code: string
  readonly isNetworkError: boolean

  constructor(status: number, code: string, message: string, isNetworkError = false) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.code = code
    this.isNetworkError = isNetworkError
  }
}

export interface ApiRequestOptions<T> extends Omit<RequestInit, 'body'> {
  body?: BodyInit | Record<string, unknown> | unknown[]
  schema?: z.ZodType<T>
}

function buildApiUrl(path: string): string {
  const base = env.VITE_API_BASE_URL.replace(/\/+$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalizedPath}`
}

async function parseJsonSafely(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}

/**
 * Shared HTTP client cho Frontend (`F13`):
 * - Đọc `VITE_API_BASE_URL` qua `env` đã validate.
 * - Luôn gửi `credentials: 'include'` để tương thích HttpOnly refresh cookie (`D03`).
 * - Chuẩn hóa lỗi `{ error: { code, message } }` và lỗi mạng về `ApiClientError`.
 */
export async function apiRequest<T>(path: string, options: ApiRequestOptions<T> = {}): Promise<T> {
  const { body, headers, schema, ...rest } = options
  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', 'application/json')

  let serializedBody: BodyInit | undefined
  if (body !== undefined) {
    if (typeof body === 'string' || body instanceof FormData || body instanceof URLSearchParams) {
      serializedBody = body
    } else {
      if (!requestHeaders.has('Content-Type')) {
        requestHeaders.set('Content-Type', 'application/json')
      }
      serializedBody = JSON.stringify(body)
    }
  }

  let response: Response
  try {
    response = await fetch(buildApiUrl(path), {
      ...rest,
      headers: requestHeaders,
      body: serializedBody,
      credentials: 'include',
    })
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      `Không thể kết nối tới Backend API (${env.VITE_API_BASE_URL}). Hãy kiểm tra server Backend đang chạy.`,
      true,
    )
  }

  const payload = await parseJsonSafely(response)

  if (!response.ok) {
    const parsedError = apiErrorSchema.safeParse(payload)
    if (parsedError.success) {
      throw new ApiClientError(
        response.status,
        parsedError.data.error.code,
        parsedError.data.error.message,
      )
    }
    throw new ApiClientError(
      response.status,
      'HTTP_ERROR',
      `Yêu cầu thất bại với mã HTTP ${response.status}.`,
    )
  }

  if (schema) {
    const parsedData = schema.safeParse(payload)
    if (!parsedData.success) {
      throw new ApiClientError(
        response.status,
        'INVALID_RESPONSE',
        'Dữ liệu phản hồi từ Backend không đúng định dạng mong đợi.',
      )
    }
    return parsedData.data
  }

  return payload as T
}

export function getApiErrorSummary(error: unknown): {
  status: number | null
  code: string
  message: string
  isNetworkError: boolean
} {
  if (error instanceof ApiClientError) {
    return {
      status: error.status > 0 ? error.status : null,
      code: error.code,
      message: error.message,
      isNetworkError: error.isNetworkError,
    }
  }
  if (error instanceof Error) {
    return {
      status: null,
      code: 'UNKNOWN_ERROR',
      message: error.message,
      isNetworkError: false,
    }
  }
  return {
    status: null,
    code: 'UNKNOWN_ERROR',
    message: 'Đã xảy ra lỗi không xác định khi gọi API.',
    isNetworkError: false,
  }
}
