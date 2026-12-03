import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { ExplorePage } from "@/pages/ExplorePage"

import { renderWithProviders } from "./utils"

// Only the filter UI is under test here, so the data hooks return fixed values.
vi.mock("@/hooks/use-posts", () => ({
  usePublishedPosts: () => ({ isPending: true }),
  useTopAuthors: () => ({ isPending: true }),
  useAuthors: () => ({
    data: [{ id: 1, username: "amina", full_name: "Amina Nakato", avatar: null, published_post_count: 6 }],
  }),
}))

describe("ExplorePage filters", () => {
  it("keeps filters behind one button but shows the active ones as removable chips", async () => {
    renderWithProviders(<ExplorePage />, { route: "/?author=amina&published_after=2026-01-01" })

    expect(screen.getByRole("searchbox", { name: "Search posts" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Filters, 2 active" })).toBeInTheDocument()
    // The author <select> itself is hidden until the Filters panel opens.
    expect(screen.queryByLabelText("Author")).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Remove filter: By Amina Nakato" }))

    expect(screen.getByRole("button", { name: "Filters, 1 active" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /By Amina Nakato/ })).not.toBeInTheDocument()
  })

  it("shows no chips and a plain Filters button when nothing is filtered", () => {
    renderWithProviders(<ExplorePage />)

    expect(screen.getByRole("button", { name: "Filters" })).toBeInTheDocument()
    expect(screen.queryByRole("list", { name: "Active filters" })).not.toBeInTheDocument()
  })
})
