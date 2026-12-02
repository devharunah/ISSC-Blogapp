import { Navigate, Outlet, useLocation } from "react-router-dom"

import { useAuth } from "@/context/auth-context"
import { PostListSkeleton } from "@/components/states"

/** Wrap routes that need a logged-in user. Others are sent to /login and brought back after. */
export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) return <PostListSkeleton count={2} />
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** The opposite: login/register pages bounce already-logged-in users home. */
export function GuestRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return null
  return isAuthenticated ? <Navigate to="/" replace /> : <Outlet />
}
