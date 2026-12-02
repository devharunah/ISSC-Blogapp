import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render } from "@testing-library/react"
import type { ReactElement } from "react"
import { MemoryRouter } from "react-router-dom"

import { AuthContext, type AuthContextValue } from "@/context/auth-context"

const noop = async () => {}

export const loggedOut: AuthContextValue = {
  user: null, isAuthenticated: false, isLoading: false, login: noop, register: noop, logout: noop,
}

/** Render with the same providers the real app uses, but a fake auth state. */
export function renderWithProviders(ui: ReactElement, { auth = loggedOut, route = "/" } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}
