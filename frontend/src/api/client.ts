import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios"

import { requestFinished, requestStarted } from "@/api/slow-start-notice"
import { AUTH_EXPIRED_EVENT, tokenStore } from "@/lib/token-store"
import type { AuthTokens } from "@/types/api"

export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api"

/** The single axios instance every API call goes through. */
export const api = axios.create({ baseURL: API_URL })

// 1) Attach the access token to every request (and notice slow ones).
api.interceptors.request.use((config) => {
  requestStarted()
  const token = tokenStore.getAccess()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 2) If a request fails with 401 (access token expired), use the refresh token
//    to get a new pair once, then replay the original request transparently.
let refreshPromise: Promise<string> | null = null

async function refreshAccessToken(): Promise<string> {
  const refresh = tokenStore.getRefresh()
  if (!refresh) throw new Error("No refresh token")
  // Plain axios (not `api`) so this call doesn't trigger the interceptor again.
  const { data } = await axios.post<AuthTokens>(`${API_URL}/auth/refresh/`, { refresh })
  tokenStore.set(data)
  return data.access
}

type RetryableConfig = InternalAxiosRequestConfig & { _retried?: boolean }

api.interceptors.response.use(
  (response) => {
    requestFinished()
    return response
  },
  async (error: AxiosError) => {
    requestFinished()
    const original = error.config as RetryableConfig | undefined
    const isAuthCall = original?.url?.startsWith("/auth/login") || original?.url?.startsWith("/auth/register")

    if (error.response?.status !== 401 || !original || original._retried || isAuthCall || !tokenStore.hasTokens()) {
      return Promise.reject(error)
    }

    original._retried = true
    try {
      // Share one refresh between requests that fail at the same moment.
      refreshPromise ??= refreshAccessToken().finally(() => (refreshPromise = null))
      const access = await refreshPromise
      original.headers.Authorization = `Bearer ${access}`
      return api(original)
    } catch {
      // The session is gone: log out locally, then replay the request once as
      // an anonymous visitor. Public pages (Explore, a published post) still
      // load; protected endpoints fail with 401 and ProtectedRoute redirects.
      tokenStore.clear()
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
      delete original.headers.Authorization
      return api(original)
    }
  },
)
