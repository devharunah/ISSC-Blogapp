import { SearchIcon, TrophyIcon, XIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"

import { AuthorAvatar } from "@/components/AuthorAvatar"
import { PageHeader } from "@/components/Layout"
import { PaginationBar } from "@/components/PaginationBar"
import { PostCard } from "@/components/PostCard"
import { EmptyState, ErrorState, PostListSkeleton } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useDebounce } from "@/hooks/use-debounce"
import { useAuthors, usePublishedPosts, useTopAuthors } from "@/hooks/use-posts"
import type { PostQueryParams } from "@/types/api"

const ALL_AUTHORS = "all" // Radix Select can't use "" as a value

/**
 * Filters live in the URL (?search=&author=&ordering=&page=) rather than in
 * component state, so results are shareable and the back button works.
 */
export function ExplorePage() {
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
  const setParam = (key: string, value: string | undefined) => {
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
      <PageHeader title="Explore" description="Discover stories from writers in the community." />

      <div className="grid gap-8 lg:grid-cols-[1fr_260px]">
        <section aria-label="Posts" className="min-w-0">
          {/* Filters */}
          <div className="mb-6 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
            <div className="relative sm:col-span-2">
              <SearchIcon className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={searchText} onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search titles and content…" className="pl-8" aria-label="Search posts" />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="author-filter">Author</Label>
              <Select value={params.author ?? ALL_AUTHORS}
                onValueChange={(v) => setParam("author", v === ALL_AUTHORS ? undefined : v)}>
                <SelectTrigger id="author-filter" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_AUTHORS}>All authors</SelectItem>
                  {authors.data?.map((a) => (
                    <SelectItem key={a.id} value={a.username}>{a.full_name} ({a.published_post_count})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="sort">Sort by</Label>
              <Select value={params.ordering} onValueChange={(v) => setParam("ordering", v === "-published_at" ? undefined : v)}>
                <SelectTrigger id="sort" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="-published_at">Newest first</SelectItem>
                  <SelectItem value="published_at">Oldest first</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="from">Published from</Label>
              <Input id="from" type="date" value={params.published_after ?? ""}
                max={params.published_before} onChange={(e) => setParam("published_after", e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="to">Published to</Label>
              <Input id="to" type="date" value={params.published_before ?? ""}
                min={params.published_after} onChange={(e) => setParam("published_before", e.target.value)} />
            </div>

            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="justify-self-start sm:col-span-2">
                <XIcon /> Clear filters
              </Button>
            )}
          </div>

          {/* Results */}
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
              <p className="mb-3 text-sm text-muted-foreground">
                {posts.data.count} post{posts.data.count === 1 ? "" : "s"}
              </p>
              <div className={`grid gap-4 transition-opacity ${posts.isPlaceholderData ? "opacity-60" : ""}`}>
                {posts.data.results.map((post) => <PostCard key={post.id} post={post} />)}
              </div>
              <PaginationBar page={posts.data.page} totalPages={posts.data.total_pages}
                onPageChange={(page) => setParam("page", String(page))} />
            </>
          )}
        </section>

        <aside><TopAuthors onSelect={(username) => setParam("author", username)} /></aside>
      </div>
    </>
  )
}

function TopAuthors({ onSelect }: { onSelect: (username: string) => void }) {
  const { data, isPending, isError } = useTopAuthors()

  return (
    <Card className="lg:sticky lg:top-20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <TrophyIcon className="size-4 text-amber-500" /> Top authors
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
        ) : isError ? (
          <p className="text-sm text-muted-foreground">Couldn't load authors.</p>
        ) : data.length === 0 ? (
          <p className="text-sm text-muted-foreground">No authors yet.</p>
        ) : (
          <ol className="space-y-1">
            {data.map((author, index) => (
              <li key={author.id}>
                <button type="button" onClick={() => onSelect(author.username)}
                  className="flex w-full items-center gap-3 rounded-md p-1.5 text-left hover:bg-muted">
                  <span className="w-4 text-sm text-muted-foreground">{index + 1}</span>
                  <AuthorAvatar name={author.full_name} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{author.full_name}</span>
                  <span className="text-xs text-muted-foreground">{author.published_post_count}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          Ranked by published posts. <Link to="/register" className="underline">Join them</Link>.
        </p>
      </CardContent>
    </Card>
  )
}
