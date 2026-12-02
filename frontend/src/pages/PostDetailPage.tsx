import { ArrowLeftIcon, PencilIcon } from "lucide-react"
import { Link, useParams } from "react-router-dom"

import { AuthorAvatar } from "@/components/AuthorAvatar"
import { EmptyState, ErrorState } from "@/components/states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/context/auth-context"
import { usePost } from "@/hooks/use-posts"
import { formatDate } from "@/lib/format"
import { isAxiosError } from "axios"

export function PostDetailPage() {
  const id = Number(useParams().id)
  const { user } = useAuth()
  const { data: post, isPending, isError, error, refetch } = usePost(id)

  if (isPending) {
    return (
      <div className="mx-auto max-w-3xl space-y-4" aria-busy="true">
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-64 w-full" />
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

  return (
    <article className="mx-auto max-w-3xl">
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link to="/"><ArrowLeftIcon /> Back</Link>
      </Button>

      <header className="space-y-4">
        {post.status === "draft" && <Badge variant="secondary">Draft — only you can see this</Badge>}
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">{post.title}</h1>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {post.published_at ? `Published ${formatDate(post.published_at)}` : `Last edited ${formatDate(post.updated_at)}`}
          </p>
          {isOwner && (
            <Button asChild variant="outline" size="sm">
              <Link to={`/posts/${post.id}/edit`}><PencilIcon /> Edit</Link>
            </Button>
          )}
        </div>
      </header>

      <Separator className="my-6" />

      <div className="leading-7 whitespace-pre-wrap">{post.content}</div>

      <Card className="mt-10">
        <CardContent className="flex items-center gap-4">
          <AuthorAvatar name={post.author.full_name} className="size-12 text-base" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground">Written by</p>
            <p className="font-semibold">{post.author.full_name}</p>
            <p className="text-sm text-muted-foreground">@{post.author.username}</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to={`/?author=${encodeURIComponent(post.author.username)}`}>More posts</Link>
          </Button>
        </CardContent>
      </Card>
    </article>
  )
}
