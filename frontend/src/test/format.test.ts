import { describe, expect, it } from "vitest"

import { paragraphs, readingTime } from "@/lib/format"

describe("readingTime", () => {
  it("rounds to whole minutes at ~200 words per minute, never below 1", () => {
    expect(readingTime("just a few words")).toBe("1 min read")
    expect(readingTime(Array(1000).fill("word").join(" "))).toBe("5 min read")
  })
})

describe("paragraphs", () => {
  it("splits on blank lines and drops empty pieces", () => {
    expect(paragraphs("First.\n\nSecond line one\nline two.\n\n\n  ")).toEqual([
      "First.",
      "Second line one\nline two.",
    ])
  })
})
