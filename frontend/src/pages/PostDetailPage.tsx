import { isAxiosError } from "axios"
import { ArrowLeftIcon, PencilIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Link, useParams } from "react-router-dom"

import { AuthorAvatar } from "@/components/AuthorAvatar"
import { CtaButton } from "@/components/CtaButton"
import { EmptyState, ErrorState } from "@/components/states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/context/auth-context"
import { usePost } from "@/hooks/use-posts"
import { formatDate, paragraphs, readingTime } from "@/lib/format"

/** One labelled column in the meta row under the title ("Author", "Published", …). */
function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1">
      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="flex min-h-7 items-center gap-2 text-sm font-semibold">{children}</dd>
    </div>
  )
}

export function PostDetailPage() {
  const id = Number(useParams().id)
  const { user } = useAuth()
  const { data: post, isPending, isError, error, refetch } = usePost(id)

  if (isPending) {
    return (
      <div className="mx-auto max-w-4xl space-y-6" aria-busy="true">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-12 w-4/5" />
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="aspect-[16/8] w-full rounded-3xl" />
      </div>
    )
  }

  if (isError) {
    if (isAxiosError(error) && error.response?.status === 404) {
      return <EmptyState title="Post not found" description="It may have been deleted or unpublished."
        action={<Button asChild variant="outline"><Link to="/">Back to explore</Link></Button>} />
    }
    return <ErrorState error={error} onRetry={() => refetch()} />
  }

  const isOwner = user?.id === post.author.id
  const authorPosts = `/?author=${encodeURIComponent(post.author.username)}`

  return (
    <article className="mx-auto max-w-4xl">
      <Link to="/" className="mb-8 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeftIcon className="size-4" /> Back to explore
      </Link>

      <header className="grid gap-6">
        {post.status === "draft" && <Badge variant="secondary" className="w-fit">Draft — only you can see this</Badge>}
        <h1 className="max-w-3xl text-4xl leading-[1.08] sm:text-5xl">{post.title}</h1>

        <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-6">
          <dl className="flex flex-wrap gap-x-10 gap-y-4">
            <Meta label="Author">
              <AuthorAvatar name={post.author.full_name} src={post.author.avatar} className="size-7" />
              {post.author.full_name}
            </Meta>
            <Meta label={post.published_at ? "Published" : "Last edited"}>
              <time dateTime={post.published_at ?? post.updated_at}>{formatDate(post.published_at ?? post.updated_at)}</time>
            </Meta>
            <Meta label="Read time">{readingTime(post.content)}</Meta>
          </dl>
          {isOwner && (
            <Button asChild variant="outline">
              <Link to={`/posts/${post.id}/edit`}><PencilIcon /> Edit post</Link>
            </Button>
          )}
        </div>
      </header>

      {post.cover_image && (
        <img src={post.cover_image} alt="" className="mt-8 aspect-[16/8] w-full rounded-3xl object-cover shadow-sm" />
      )}

      {/* ~68 characters per line and generous line height: the comfortable reading range. */}
      <div className="mx-auto mt-10 max-w-[68ch] space-y-6 text-[1.0625rem] leading-[1.8] text-foreground/90 sm:text-lg">
        {paragraphs(post.content).map((text, index) => <p key={index} className="whitespace-pre-line">{text}</p>)}
      </div>

      <aside className="mx-auto mt-14 flex max-w-[68ch] flex-col gap-4 rounded-3xl border bg-card p-6 sm:flex-row sm:items-center">
        <AuthorAvatar name={post.author.full_name} src={post.author.avatar} className="size-14 text-base" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Written by</p>
          <p className="font-heading text-lg font-extrabold">{post.author.full_name}</p>
          <p className="text-sm text-muted-foreground">@{post.author.username}</p>
        </div>
        <CtaButton to={authorPosts} size="md">More from {post.author.full_name.split(" ")[0]}</CtaButton>
      </aside>
    </article>
  )
}
