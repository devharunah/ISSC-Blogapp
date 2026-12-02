import type { AuthTokens } from "@/types/api"

const ACCESS_KEY = "blog.access"
const REFRESH_KEY = "blog.refresh"

/**
 * Tiny wrapper around localStorage for the JWT pair.
 * (Trade-off: simple and survives reloads; an httpOnly cookie would be safer
 * against XSS but needs extra CSRF handling on the backend.)
 */
export const tokenStore = {
  getAccess: () => localStorage.getItem(ACCESS_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  hasTokens: () => Boolean(localStorage.getItem(REFRESH_KEY)),
  set(tokens: AuthTokens) {
    localStorage.setItem(ACCESS_KEY, tokens.access)
    localStorage.setItem(REFRESH_KEY, tokens.refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

/** Fired when the session can't be refreshed; AuthProvider listens and logs out. */
export const AUTH_EXPIRED_EVENT = "auth:expired"
