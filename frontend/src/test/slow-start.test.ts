import { toast } from "sonner"
import { afterEach, describe, expect, it, vi } from "vitest"

import { requestFinished, requestStarted } from "@/api/slow-start-notice"

vi.mock("sonner", () => ({ toast: { loading: vi.fn(), dismiss: vi.fn() } }))

describe("slow-start notice", () => {
  afterEach(() => vi.useRealTimers())

  it("stays quiet for fast requests", () => {
    vi.useFakeTimers()
    requestStarted()
    vi.advanceTimersByTime(1000)
    requestFinished()
    vi.advanceTimersByTime(10_000)
    expect(toast.loading).not.toHaveBeenCalled()
  })

  it("explains a sleeping server, then clears once the API answers", () => {
    vi.useFakeTimers()
    requestStarted()
    vi.advanceTimersByTime(4000)
    expect(toast.loading).toHaveBeenCalledWith("Waking up the server…", expect.objectContaining({ id: "slow-start" }))

    requestFinished()
    expect(toast.dismiss).toHaveBeenCalledWith("slow-start")
  })
})
