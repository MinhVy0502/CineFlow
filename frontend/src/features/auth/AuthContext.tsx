import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ApiClientError, configureApiAuth } from '@/lib/api-client'
import {
  type LoginRequestPayload,
  type RegisterRequestPayload,
  type UserProfile,
  fetchCsrfToken,
  fetchMyProfileRequest,
  loginWithEmailRequest,
  logoutSessionRequest,
  refreshSessionRequest,
  registerCustomerRequest,
} from './auth-api'
import { AuthContext, type AuthContextValue } from './auth-context'

interface BootstrapSnapshot {
  accessToken: string | null
  csrfToken: string | null
  user: UserProfile | null
}

const AUTH_CHANNEL_NAME = 'cineflow_auth_sync'

// Deduplicate F5 bootstrap refresh across React StrictMode remounts so strict
// one-time refresh token rotation never sees a duplicate concurrent /auth/refresh.
let bootstrapFlightPromise: Promise<BootstrapSnapshot> | null = null

async function runBootstrapSnapshot(): Promise<BootstrapSnapshot> {
  const { csrfToken } = await fetchCsrfToken()
  try {
    const refreshed = await refreshSessionRequest(csrfToken)
    const user = await fetchMyProfileRequest(refreshed.accessToken)
    return {
      accessToken: refreshed.accessToken,
      csrfToken,
      user,
    }
  } catch (error) {
    if (error instanceof ApiClientError && (error.status === 401 || error.status === 403)) {
      return {
        accessToken: null,
        csrfToken,
        user: null,
      }
    }
    throw error
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isBootstrapping, setIsBootstrapping] = useState(true)

  const accessTokenRef = useRef<string | null>(null)
  const csrfTokenRef = useRef<string | null>(null)
  const csrfFlightRef = useRef<Promise<string> | null>(null)
  const refreshFlightRef = useRef<Promise<string | null> | null>(null)
  const channelRef = useRef<BroadcastChannel | null>(null)

  const clearLocalSession = useCallback(() => {
    accessTokenRef.current = null
    setUser(null)
  }, [])

  const ensureCsrfToken = useCallback(async (forceFresh = false): Promise<string> => {
    if (!forceFresh && csrfTokenRef.current) {
      return csrfTokenRef.current
    }
    if (!forceFresh && csrfFlightRef.current) {
      return csrfFlightRef.current
    }
    const flight = fetchCsrfToken()
      .then((res) => {
        csrfTokenRef.current = res.csrfToken
        return res.csrfToken
      })
      .finally(() => {
        if (csrfFlightRef.current === flight) {
          csrfFlightRef.current = null
        }
      })
    csrfFlightRef.current = flight
    return flight
  }, [])

  const refreshAccessToken = useCallback(async (): Promise<string | null> => {
    if (refreshFlightRef.current) {
      return refreshFlightRef.current
    }

    const flight = (async () => {
      try {
        let csrf = await ensureCsrfToken()
        try {
          const refreshed = await refreshSessionRequest(csrf)
          accessTokenRef.current = refreshed.accessToken
          return refreshed.accessToken
        } catch (error) {
          if (error instanceof ApiClientError && error.status === 403) {
            csrf = await ensureCsrfToken(true)
            const retried = await refreshSessionRequest(csrf)
            accessTokenRef.current = retried.accessToken
            return retried.accessToken
          }
          throw error
        }
      } catch {
        clearLocalSession()
        return null
      }
    })().finally(() => {
      if (refreshFlightRef.current === flight) {
        refreshFlightRef.current = null
      }
    })

    refreshFlightRef.current = flight
    return flight
  }, [clearLocalSession, ensureCsrfToken])

  useEffect(() => {
    configureApiAuth({
      getAccessToken: () => accessTokenRef.current,
      getCsrfToken: () => ensureCsrfToken().catch(() => null),
      refreshAccessToken,
      onAuthFailure: () => {
        clearLocalSession()
      },
    })
    return () => {
      configureApiAuth(null)
    }
  }, [clearLocalSession, ensureCsrfToken, refreshAccessToken])

  const broadcastEvent = useCallback((type: 'LOGOUT' | 'SESSION_UPDATED') => {
    try {
      channelRef.current?.postMessage({ type })
    } catch {
      // Ignore BroadcastChannel errors on restricted contexts.
    }
  }, [])

  const applyBootstrap = useCallback(async () => {
    const flight = (bootstrapFlightPromise ??= runBootstrapSnapshot().finally(() => {
      setTimeout(() => {
        if (bootstrapFlightPromise === flight) {
          bootstrapFlightPromise = null
        }
      }, 800)
    }))

    const snapshot = await flight
    accessTokenRef.current = snapshot.accessToken
    csrfTokenRef.current = snapshot.csrfToken
    setUser(snapshot.user)
  }, [])

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      try {
        await applyBootstrap()
      } catch {
        if (!cancelled) {
          clearLocalSession()
        }
      } finally {
        if (!cancelled) {
          setIsBootstrapping(false)
        }
      }
    }

    void init()

    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(AUTH_CHANNEL_NAME)
      channelRef.current = channel
      channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
        if (event.data?.type === 'LOGOUT') {
          bootstrapFlightPromise = null
          clearLocalSession()
        } else if (event.data?.type === 'SESSION_UPDATED') {
          bootstrapFlightPromise = null
          void applyBootstrap().catch(() => clearLocalSession())
        }
      }
    }

    return () => {
      cancelled = true
      channelRef.current?.close()
      channelRef.current = null
    }
  }, [applyBootstrap, clearLocalSession])

  const login = useCallback(
    async (payload: LoginRequestPayload) => {
      bootstrapFlightPromise = null
      const session = await loginWithEmailRequest(payload)
      accessTokenRef.current = session.accessToken
      setUser(session.user)
      void ensureCsrfToken(true).catch(() => undefined)
      broadcastEvent('SESSION_UPDATED')
      return session.user
    },
    [broadcastEvent, ensureCsrfToken],
  )

  const register = useCallback(
    async (payload: RegisterRequestPayload) => {
      bootstrapFlightPromise = null
      const session = await registerCustomerRequest(payload)
      accessTokenRef.current = session.accessToken
      setUser(session.user)
      void ensureCsrfToken(true).catch(() => undefined)
      broadcastEvent('SESSION_UPDATED')
      return session.user
    },
    [broadcastEvent, ensureCsrfToken],
  )

  const logout = useCallback(async () => {
    bootstrapFlightPromise = null
    try {
      const csrf = await ensureCsrfToken()
      await logoutSessionRequest(csrf)
    } catch {
      // Clear local memory state even if refresh cookie had already expired.
    } finally {
      clearLocalSession()
      csrfTokenRef.current = null
      broadcastEvent('LOGOUT')
    }
  }, [broadcastEvent, clearLocalSession, ensureCsrfToken])

  const refreshProfile = useCallback(async () => {
    const token = accessTokenRef.current ?? (await refreshAccessToken())
    if (!token) {
      clearLocalSession()
      return null
    }
    const profile = await fetchMyProfileRequest(token)
    setUser(profile)
    return profile
  }, [clearLocalSession, refreshAccessToken])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isBootstrapping,
      isAuthenticated: user !== null,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [isBootstrapping, login, logout, refreshProfile, register, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
