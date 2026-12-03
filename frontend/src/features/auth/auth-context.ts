import { createContext, useContext } from 'react'
import type { LoginRequestPayload, RegisterRequestPayload, UserProfile } from './auth-api'

export interface AuthContextValue {
  user: UserProfile | null
  isBootstrapping: boolean
  isAuthenticated: boolean
  login: (payload: LoginRequestPayload) => Promise<UserProfile>
  register: (payload: RegisterRequestPayload) => Promise<UserProfile>
  logout: () => Promise<void>
  refreshProfile: () => Promise<UserProfile | null>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider')
  }
  return context
}
