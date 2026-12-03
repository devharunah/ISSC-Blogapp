import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"

import { authApi } from "@/api/endpoints"
import { AuthContext, type AuthContextValue } from "@/context/auth-context"
import { queryKeys } from "@/hooks/use-posts"
import { AUTH_EXPIRED_EVENT, tokenStore } from "@/lib/token-store"
import type { RegisterInput } from "@/types/api"

/**
 * Holds "who is logged in". Tokens live in localStorage (tokenStore); the
 * current user is fetched from /auth/me/ and cached by TanStack Query, so the
 * Profile page can update it with `setQueryData` and everyone re-renders.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [hasToken, setHasToken] = useState(tokenStore.hasTokens)

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: authApi.me,
    enabled: hasToken,
    staleTime: Infinity,
    retry: false,
  })

  const clearSession = useCallback(() => {
    tokenStore.clear()
    setHasToken(false)
    // Drop every cached response (it may contain private data, e.g. drafts) and
    // refetch whatever is on screen as an anonymous visitor. Unlike `clear()`,
    // this doesn't strand queries that are mid-flight in a loading state.
    queryClient.removeQueries({ queryKey: queryKeys.me })
    void queryClient.resetQueries()
  }, [queryClient])

  // The axios interceptor fires this when a refresh token is rejected.
  useEffect(() => {
    window.addEventListener(AUTH_EXPIRED_EVENT, clearSession)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, clearSession)
  }, [clearSession])

  const login = useCallback(
    async (username: string, password: string) => {
      tokenStore.set(await authApi.login(username, password))
      queryClient.setQueryData(queryKeys.me, await authApi.me())
      setHasToken(true)
    },
    [queryClient],
  )

  const register = useCallback(
    async (data: RegisterInput) => {
      const { user, access, refresh } = await authApi.register(data)
      tokenStore.set({ access, refresh })
      queryClient.setQueryData(queryKeys.me, user)
      setHasToken(true)
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    const refresh = tokenStore.getRefresh()
    try {
      if (refresh) await authApi.logout(refresh) // blacklist on the server
    } catch {
      // Even if the server call fails, the user must end up logged out locally.
    } finally {
      clearSession()
    }
  }, [clearSession])

  const value = useMemo<AuthContextValue>(() => {
    const user = hasToken ? (meQuery.data ?? null) : null
    return {
      user,
      isAuthenticated: user !== null,
      isLoading: hasToken && meQuery.isPending,
      login,
      register,
      logout,
    }
  }, [hasToken, meQuery.data, meQuery.isPending, login, register, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
