import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Route, Routes } from "react-router-dom"
import { describe, expect, it, vi } from "vitest"

import { PostForm } from "@/components/PostForm"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { LoginPage, RegisterPage } from "@/pages/AuthPages"
import type { User } from "@/types/api"

import { loggedOut, renderWithProviders } from "./utils"

const user: User = {
  id: 1, full_name: "Jane Doe", username: "jane", email: "jane@example.com",
  created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
}

describe("PostForm", () => {
  it("shows validation errors and does not submit empty fields", async () => {
    const onSubmit = vi.fn()
    renderWithProviders(<PostForm onSubmit={onSubmit} />)

    await userEvent.click(screen.getByRole("button", { name: "Publish" }))

    expect(await screen.findByText("Title is required")).toBeInTheDocument()
    expect(screen.getByText("Content is required")).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("submits with the status of the button that was clicked", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    renderWithProviders(<PostForm onSubmit={onSubmit} />)

    await userEvent.type(screen.getByLabelText("Title"), "Hello")
    await userEvent.type(screen.getByLabelText("Content"), "World")
    await userEvent.click(screen.getByRole("button", { name: "Save draft" }))

    expect(onSubmit).toHaveBeenCalledWith({ title: "Hello", content: "World", status: "draft" })
  })
})

describe("RegisterPage", () => {
  it("requires matching passwords", async () => {
    renderWithProviders(<RegisterPage />)

    await userEvent.type(screen.getByLabelText("Full name"), "Jane Doe")
    await userEvent.type(screen.getByLabelText("Username"), "jane")
    await userEvent.type(screen.getByLabelText("Email"), "jane@example.com")
    await userEvent.type(screen.getByLabelText("Password"), "Str0ng-Passw0rd!")
    await userEvent.type(screen.getByLabelText("Confirm password"), "different")
    await userEvent.click(screen.getByRole("button", { name: "Create account" }))

    expect(await screen.findByText("Passwords do not match")).toBeInTheDocument()
  })
})

describe("LoginPage", () => {
  it("calls login with the entered credentials", async () => {
    const login = vi.fn().mockResolvedValue(undefined)
    renderWithProviders(<LoginPage />, { auth: { ...loggedOut, login } })

    await userEvent.type(screen.getByLabelText("Username or email"), "jane")
    await userEvent.type(screen.getByLabelText("Password"), "secret")
    await userEvent.click(screen.getByRole("button", { name: "Log in" }))

    expect(login).toHaveBeenCalledWith("jane", "secret")
  })
})

describe("ProtectedRoute", () => {
  const routes = (
    <Routes>
      <Route path="/login" element={<p>Login page</p>} />
      <Route element={<ProtectedRoute />}>
        <Route path="/my-posts" element={<p>Secret posts</p>} />
      </Route>
    </Routes>
  )

  it("redirects logged-out visitors to /login", () => {
    renderWithProviders(routes, { route: "/my-posts" })
    expect(screen.getByText("Login page")).toBeInTheDocument()
  })

  it("renders the page for logged-in users", () => {
    renderWithProviders(routes, { route: "/my-posts", auth: { ...loggedOut, user, isAuthenticated: true } })
    expect(screen.getByText("Secret posts")).toBeInTheDocument()
  })
})
