import { fireEvent, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Route, Routes } from "react-router-dom"
import { describe, expect, it, vi } from "vitest"

import { PostForm } from "@/components/PostForm"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { LoginPage, RegisterPage } from "@/pages/AuthPages"
import type { User } from "@/types/api"

import { loggedOut, renderWithProviders } from "./utils"

const user: User = {
  id: 1, full_name: "Jane Doe", username: "jane", email: "jane@example.com", avatar: null,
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

  it("sends a picked cover image with the post", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    const { container } = renderWithProviders(<PostForm onSubmit={onSubmit} />)
    const cover = new File(["img"], "cover.png", { type: "image/png" })

    await userEvent.upload(container.querySelector<HTMLInputElement>("input[type=file]")!, cover)
    expect(await screen.findByAltText("Cover preview")).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText("Title"), "Hello")
    await userEvent.type(screen.getByLabelText("Content"), "World")
    await userEvent.click(screen.getByRole("button", { name: "Publish" }))

    expect(onSubmit).toHaveBeenCalledWith({ title: "Hello", content: "World", status: "published", cover_image: cover })
  })

  it("rejects files that aren't supported images before uploading", async () => {
    const { container } = renderWithProviders(<PostForm onSubmit={vi.fn()} />)
    const gif = new File(["gif"], "anim.gif", { type: "image/gif" })

    // fireEvent skips the browser's accept= filter, like a drag-and-drop would.
    fireEvent.change(container.querySelector("input[type=file]")!, { target: { files: [gif] } })

    expect(await screen.findByRole("alert")).toHaveTextContent("Please choose a JPG, PNG or WebP image.")
    expect(screen.queryByAltText("Cover preview")).not.toBeInTheDocument()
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

  it("lets you show and hide the password", async () => {
    renderWithProviders(<LoginPage />)
    const password = screen.getByLabelText("Password")
    await userEvent.type(password, "secret")
    expect(password).toHaveAttribute("type", "password")

    await userEvent.click(screen.getByRole("button", { name: "Show password" }))
    expect(password).toHaveAttribute("type", "text")
    expect(password).toHaveValue("secret")

    await userEvent.click(screen.getByRole("button", { name: "Hide password" }))
    expect(password).toHaveAttribute("type", "password")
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
