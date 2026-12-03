import { apiRequest } from '@/lib/api-client'

export type UserRole = 'CUSTOMER' | 'ADMIN'
export type UserStatus = 'ACTIVE' | 'LOCKED'

export interface UserProfile {
  id: string
  fullName: string
  email: string
  phone: string | null
  avatarUrl: string | null
  role: UserRole
  status: UserStatus
  createdAt: string
  updatedAt: string
}

export interface AuthSessionResponse {
  accessToken: string
  expiresInSeconds: number
  user: UserProfile
}

export interface RefreshTokenResponse {
  accessToken: string
  expiresInSeconds: number
}

export interface CsrfTokenResponse {
  csrfToken: string
}

export type RegisterRequestPayload = {
  fullName: string
  email: string
  password: string
}

export type LoginRequestPayload = {
  email: string
  password: string
}

export function fetchCsrfToken(signal?: AbortSignal) {
  return apiRequest<CsrfTokenResponse>('/auth/csrf', {
    method: 'GET',
    skipAuth: true,
    signal,
  })
}

export function registerCustomerRequest(payload: RegisterRequestPayload) {
  return apiRequest<AuthSessionResponse>('/auth/register', {
    method: 'POST',
    body: payload,
    skipAuth: true,
  })
}

export function loginWithEmailRequest(payload: LoginRequestPayload) {
  return apiRequest<AuthSessionResponse>('/auth/login', {
    method: 'POST',
    body: payload,
    skipAuth: true,
  })
}

export function refreshSessionRequest(csrfToken: string) {
  return apiRequest<RefreshTokenResponse>('/auth/refresh', {
    method: 'POST',
    skipAuth: true,
    headers: {
      'X-CSRF-Token': csrfToken,
    },
  })
}

export function logoutSessionRequest(csrfToken: string) {
  return apiRequest<void>('/auth/logout', {
    method: 'POST',
    skipAuth: true,
    headers: {
      'X-CSRF-Token': csrfToken,
    },
  })
}

export function fetchMyProfileRequest(accessToken: string, signal?: AbortSignal) {
  return apiRequest<UserProfile>('/me', {
    method: 'GET',
    skipAuth: true,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })
}
