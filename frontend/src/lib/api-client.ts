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
  readonly isAborted: boolean

  constructor(
    status: number,
    code: string,
    message: string,
    isNetworkError = false,
    isAborted = false,
  ) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.code = code
    this.isNetworkError = isNetworkError
    this.isAborted = isAborted
  }
}

export type JsonBody = Record<string, unknown> | unknown[]

export interface ApiRequestOptions<T> extends Omit<RequestInit, 'body'> {
  body?: BodyInit | JsonBody
  schema?: z.ZodType<T>
  skipAuth?: boolean
  includeCsrf?: boolean
}

export interface ApiAuthHooks {
  getAccessToken: () => string | null
  getCsrfToken: () => Promise<string | null>
  refreshAccessToken: () => Promise<string | null>
  onAuthFailure?: () => void
}

let authHooks: ApiAuthHooks | null = null
let activeRefreshPromise: Promise<string | null> | null = null

/**
 * Gắn hook xác thực tập trung từ AuthContext (P2-00 / FR-02):
 * - Đính kèm Bearer token trong memory (không dùng localStorage).
 * - Đảm bảo single-flight refresh khi nhiều request gặp 401 đồng thời.
 */
export function configureApiAuth(hooks: ApiAuthHooks | null): void {
  authHooks = hooks
}

async function runSingleFlightRefresh(): Promise<string | null> {
  if (!authHooks) return null
  if (!activeRefreshPromise) {
    activeRefreshPromise = authHooks.refreshAccessToken().finally(() => {
      activeRefreshPromise = null
    })
  }
  return activeRefreshPromise
}

function buildApiUrl(path: string): string {
  const base = env.VITE_API_BASE_URL.replace(/\/+$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalizedPath}`
}

async function parseJsonSafely(response: Response, signal?: AbortSignal | null): Promise<unknown> {
  let text = ''
  try {
    text = await response.text()
  } catch (error) {
    if (signal?.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
      throw new ApiClientError(0, 'REQUEST_ABORTED', 'Yêu cầu đã bị hủy.', false, true)
    }
    throw new ApiClientError(
      response.status,
      'INVALID_RESPONSE',
      'Không thể đọc dữ liệu phản hồi từ Backend.',
    )
  }
  if (!text) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}

function isBinaryOrNativeBody(body: BodyInit | JsonBody): body is BodyInit {
  return (
    typeof body === 'string' ||
    body instanceof FormData ||
    body instanceof URLSearchParams ||
    body instanceof Blob ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body) ||
    (typeof ReadableStream !== 'undefined' && body instanceof ReadableStream)
  )
}

function serializeRequestBody(
  body: BodyInit | JsonBody | undefined,
  headers: Headers,
): BodyInit | undefined {
  if (body === undefined) return undefined
  if (isBinaryOrNativeBody(body)) {
    return body
  }
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  return JSON.stringify(body)
}

async function executeApiRequest<T>(
  path: string,
  options: ApiRequestOptions<T>,
  hasRetriedAuth: boolean,
): Promise<T> {
  const { body, headers, schema, skipAuth = false, includeCsrf = false, ...rest } = options
  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', 'application/json')

  if (!skipAuth && authHooks) {
    const token = authHooks.getAccessToken()
    if (token && !requestHeaders.has('Authorization')) {
      requestHeaders.set('Authorization', `Bearer ${token}`)
    }
  }

  if (includeCsrf && authHooks && !requestHeaders.has('X-CSRF-Token')) {
    const csrfToken = await authHooks.getCsrfToken()
    if (csrfToken) {
      requestHeaders.set('X-CSRF-Token', csrfToken)
    }
  }

  const serializedBody = serializeRequestBody(body, requestHeaders)

  let response: Response
  try {
    response = await fetch(buildApiUrl(path), {
      ...rest,
      headers: requestHeaders,
      body: serializedBody,
      credentials: 'include',
    })
  } catch (error) {
    if (rest.signal?.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
      throw new ApiClientError(0, 'REQUEST_ABORTED', 'Yêu cầu đã bị hủy.', false, true)
    }
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      `Không thể kết nối tới Backend API (${env.VITE_API_BASE_URL}). Hãy kiểm tra server Backend đang chạy.`,
      true,
    )
  }

  const payload = await parseJsonSafely(response, rest.signal)

  if (response.status === 401 && !skipAuth && !hasRetriedAuth && authHooks) {
    const nextToken = await runSingleFlightRefresh()
    if (nextToken) {
      return executeApiRequest(path, options, true)
    }
    authHooks.onAuthFailure?.()
  }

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

/**
 * Shared HTTP client cho Frontend (`F13` / `P2-00`):
 * - Đọc `VITE_API_BASE_URL` qua `env` đã validate.
 * - Luôn gửi `credentials: 'include'` để tương thích HttpOnly refresh cookie (`D03`).
 * - Hỗ trợ single-flight refresh 401, CSRF header, hủy request (`AbortError`) và payload nhị phân.
 * - Chuẩn hóa lỗi `{ error: { code, message } }` và lỗi mạng về `ApiClientError`.
 */
export async function apiRequest<T>(path: string, options: ApiRequestOptions<T> = {}): Promise<T> {
  return executeApiRequest(path, options, false)
}

export function getApiErrorSummary(error: unknown): {
  status: number | null
  code: string
  message: string
  isNetworkError: boolean
  isAborted: boolean
} {
  if (error instanceof ApiClientError) {
    return {
      status: error.status > 0 ? error.status : null,
      code: error.code,
      message: error.message,
      isNetworkError: error.isNetworkError,
      isAborted: error.isAborted,
    }
  }
  if (error instanceof Error) {
    return {
      status: null,
      code: 'UNKNOWN_ERROR',
      message: error.message,
      isNetworkError: false,
      isAborted: false,
    }
  }
  return {
    status: null,
    code: 'UNKNOWN_ERROR',
    message: 'Đã xảy ra lỗi không xác định khi gọi API.',
    isNetworkError: false,
    isAborted: false,
  }
}
