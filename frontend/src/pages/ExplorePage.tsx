import { PenLineIcon, SearchIcon, SlidersHorizontalIcon, TrophyIcon, XIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"

import { AuthorAvatar } from "@/components/AuthorAvatar"
import { CtaButton } from "@/components/CtaButton"
import { PaginationBar } from "@/components/PaginationBar"
import { PostCard } from "@/components/PostCard"
import { EmptyState, ErrorState, PostListSkeleton } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/context/auth-context"
import { useDebounce } from "@/hooks/use-debounce"
import { useAuthors, usePublishedPosts, useTopAuthors } from "@/hooks/use-posts"
import { formatDate } from "@/lib/format"
import type { AuthorStats, PostQueryParams } from "@/types/api"

const ALL_AUTHORS = "all" // Radix Select can't use "" as a value

type SetParam = (key: string, value: string | undefined) => void

/**
 * Filters live in the URL (?search=&author=&ordering=&page=) rather than in
 * component state, so results are shareable and the back button works.
 *
 * Layout follows progressive disclosure: one search box is always visible;
 * the less-used filters (author, date range) wait behind a "Filters" button,
 * and whatever is active shows as removable chips so nothing is hidden by surprise.
 */
export function ExplorePage() {
  const { isAuthenticated } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchText, setSearchText] = useState(searchParams.get("search") ?? "")
  const debouncedSearch = useDebounce(searchText.trim())

  const params: PostQueryParams = {
    page: Number(searchParams.get("page") ?? 1),
    search: searchParams.get("search") ?? undefined,
    author: searchParams.get("author") ?? undefined,
    ordering: searchParams.get("ordering") === "published_at" ? "published_at" : "-published_at",
    published_after: searchParams.get("published_after") ?? undefined,
    published_before: searchParams.get("published_before") ?? undefined,
  }

  /** Change one filter; any filter change sends you back to page 1. */
  const setParam: SetParam = (key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value) next.set(key, value)
      else next.delete(key)
      if (key !== "page") next.delete("page")
      return next
    })
  }

  // Push the debounced search box into the URL (avoids one request per keystroke).
  useEffect(() => {
    if (debouncedSearch !== (searchParams.get("search") ?? "")) setParam("search", debouncedSearch)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to the debounced text
  }, [debouncedSearch])

  const posts = usePublishedPosts(params)
  const authors = useAuthors()
  const hasFilters = Boolean(params.search || params.author || params.published_after || params.published_before)

  const clearFilters = () => {
    setSearchText("")
    setSearchParams({})
  }

  return (
    <>
      {/* Hero */}
      <section className="mb-10 grid gap-6 pt-2 sm:pt-6">
        <div className="grid gap-3">
          <h1 className="text-[2.6rem] leading-[1.02] sm:text-6xl">
            Stories worth <span className="text-highlight">reading.</span>
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Ideas, guides and opinions from writers in the community.
          </p>
        </div>

        <div className="grid gap-3">
          <div className="flex gap-2 sm:max-w-2xl">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" value={searchText} onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search posts" aria-label="Search posts"
                className="h-12 rounded-full border-transparent bg-muted pl-12 text-base shadow-none focus-visible:border-ring focus-visible:bg-card dark:bg-muted" />
            </div>
            <FiltersSheet params={params} setParam={setParam} authors={authors.data}
              resultCount={posts.data?.count} onClear={clearFilters} />
          </div>
          <ActiveFilterChips params={params} authors={authors.data} setParam={setParam}
            onClearAll={clearFilters} onClearSearch={() => setSearchText("")} />
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
        <section aria-label="Posts" className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl">{params.search ? "Results" : "Latest posts"}</h2>
            <div className="flex items-center gap-3">
              {posts.data && (
                <span className="text-sm text-muted-foreground" aria-live="polite">
                  {posts.data.count} post{posts.data.count === 1 ? "" : "s"}
                </span>
              )}
              <Select value={params.ordering} onValueChange={(v) => setParam("ordering", v === "-published_at" ? undefined : v)}>
                <SelectTrigger size="sm" aria-label="Sort posts" className="rounded-full"><SelectValue /></SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="-published_at">Newest first</SelectItem>
                  <SelectItem value="published_at">Oldest first</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {posts.isPending ? (
            <PostListSkeleton />
          ) : posts.isError ? (
            <ErrorState error={posts.error} onRetry={() => posts.refetch()} />
          ) : posts.data.results.length === 0 ? (
            <EmptyState
              title={hasFilters ? "No posts match your filters" : "No posts yet"}
              description={hasFilters ? "Try a different search or clear the filters." : "Be the first to publish something!"}
              action={hasFilters && <Button variant="outline" onClick={clearFilters}>Clear filters</Button>}
            />
          ) : (
            <>
              <div className={`grid gap-6 transition-opacity sm:grid-cols-2 ${posts.isPlaceholderData ? "opacity-60" : ""}`}>
                {posts.data.results.map((post) => <PostCard key={post.id} post={post} />)}
              </div>
              <PaginationBar page={posts.data.page} totalPages={posts.data.total_pages}
                onPageChange={(page) => setParam("page", String(page))} />
            </>
          )}
        </section>

        <aside className="grid content-start gap-6 lg:sticky lg:top-24 lg:self-start">
          <TopAuthors onSelect={(username) => setParam("author", username)} />
          <WriteCallout isAuthenticated={isAuthenticated} />
        </aside>
      </div>
    </>
  )
}

/** Author and date-range filters, tucked into a side panel until needed. */
function FiltersSheet({ params, setParam, authors, resultCount, onClear }: {
  params: PostQueryParams
  setParam: SetParam
  authors?: AuthorStats[]
  resultCount?: number
  onClear: () => void
}) {
  const activeCount = [params.author, params.published_after, params.published_before].filter(Boolean).length

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="relative h-12 rounded-full px-5"
          aria-label={activeCount ? `Filters, ${activeCount} active` : "Filters"}>
          <SlidersHorizontalIcon />
          <span className="hidden sm:inline">Filters</span>
          {activeCount > 0 && (
            <span aria-hidden className="grid size-5 place-items-center rounded-full bg-brand text-[0.7rem] font-bold text-brand-foreground">
              {activeCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-heading text-xl font-extrabold">Filters</SheetTitle>
          <SheetDescription>Narrow the feed by author or publish date. Results update as you go.</SheetDescription>
        </SheetHeader>

        <div className="grid gap-6 px-4">
          <div className="grid gap-2">
            <Label htmlFor="author-filter">Author</Label>
            <Select value={params.author ?? ALL_AUTHORS}
              onValueChange={(v) => setParam("author", v === ALL_AUTHORS ? undefined : v)}>
              <SelectTrigger id="author-filter" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_AUTHORS}>All authors</SelectItem>
                {authors?.map((a) => (
                  <SelectItem key={a.id} value={a.username}>{a.full_name} ({a.published_post_count})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Published between</legend>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="from" className="text-xs text-muted-foreground">From</Label>
                <Input id="from" type="date" value={params.published_after ?? ""}
                  max={params.published_before} onChange={(e) => setParam("published_after", e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="to" className="text-xs text-muted-foreground">To</Label>
                <Input id="to" type="date" value={params.published_before ?? ""}
                  min={params.published_after} onChange={(e) => setParam("published_before", e.target.value)} />
              </div>
            </div>
          </fieldset>
        </div>

        <SheetFooter className="flex-row gap-2">
          <Button variant="ghost" onClick={onClear} className="flex-1">Clear all</Button>
          <SheetClose asChild>
            <Button className="flex-1">
              {resultCount === undefined ? "Show posts" : `Show ${resultCount} post${resultCount === 1 ? "" : "s"}`}
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

/** Removable chips for every active filter, so hidden filters never surprise anyone. */
function ActiveFilterChips({ params, authors, setParam, onClearAll, onClearSearch }: {
  params: PostQueryParams
  authors?: AuthorStats[]
  setParam: SetParam
  onClearAll: () => void
  onClearSearch: () => void
}) {
  const authorName = authors?.find((a) => a.username === params.author)?.full_name ?? params.author
  const chips = [
    params.search && { key: "search", label: `“${params.search}”`, onRemove: onClearSearch },
    params.author && { key: "author", label: `By ${authorName}`, onRemove: () => setParam("author", undefined) },
    params.published_after && {
      key: "from", label: `From ${formatDate(params.published_after)}`, onRemove: () => setParam("published_after", undefined),
    },
    params.published_before && {
      key: "to", label: `Until ${formatDate(params.published_before)}`, onRemove: () => setParam("published_before", undefined),
    },
  ].filter((chip): chip is { key: string; label: string; onRemove: () => void } => Boolean(chip))

  if (chips.length === 0) return null

  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips.map((chip) => (
        <li key={chip.key}>
          <button type="button" onClick={chip.onRemove} aria-label={`Remove filter: ${chip.label}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-highlight/12 pr-2 pl-3 text-sm font-medium text-highlight transition-colors hover:bg-highlight/20">
            {chip.label} <XIcon className="size-3.5" />
          </button>
        </li>
      ))}
      {chips.length > 1 && (
        <li>
          <Button variant="link" size="sm" onClick={onClearAll} className="text-muted-foreground">Clear all</Button>
        </li>
      )}
    </ul>
  )
}

function TopAuthors({ onSelect }: { onSelect: (username: string) => void }) {
  const { data, isPending, isError } = useTopAuthors()

  return (
    <section className="rounded-3xl border bg-card p-5">
      <h2 className="mb-4 flex items-center gap-2 text-lg">
        <TrophyIcon className="size-4 text-amber-500" /> Top authors
      </h2>
      {isPending ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
      ) : isError ? (
        <p className="text-sm text-muted-foreground">Couldn't load authors.</p>
      ) : data.length === 0 ? (
        <p className="text-sm text-muted-foreground">No authors yet.</p>
      ) : (
        <ol className="space-y-1">
          {data.map((author, index) => (
            <li key={author.id}>
              <button type="button" onClick={() => onSelect(author.username)}
                className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-muted">
                <span className="w-4 text-sm font-semibold text-muted-foreground">{index + 1}</span>
                <AuthorAvatar name={author.full_name} src={author.avatar} className="size-9" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{author.full_name}</span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                  {author.published_post_count}
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Ranked by published posts.</p>
    </section>
  )
}

function WriteCallout({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <section className="grid gap-4 rounded-3xl bg-primary p-6 text-primary-foreground">
      <PenLineIcon className="size-6 text-brand" aria-hidden />
      <div className="grid gap-1.5">
        <h2 className="text-xl text-primary-foreground">Got something to say?</h2>
        <p className="text-sm text-primary-foreground/75">Drafts are private until you hit publish.</p>
      </div>
      <CtaButton to={isAuthenticated ? "/posts/new" : "/register"} size="md"
        className="bg-primary-foreground text-primary hover:bg-primary-foreground/90">
        {isAuthenticated ? "Write a post" : "Start writing"}
      </CtaButton>
    </section>
  )
}
