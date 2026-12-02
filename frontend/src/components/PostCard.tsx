import type { ReactNode } from "react"
import { Link } from "react-router-dom"

import { AuthorAvatar } from "@/components/AuthorAvatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { excerpt, formatDate } from "@/lib/format"
import type { Post } from "@/types/api"

interface PostCardProps {
  post: Post
  /** Show Draft/Published badge (used on "My posts"). */
  showStatus?: boolean
  /** Extra buttons, e.g. edit / delete on "My posts". */
  actions?: ReactNode
}

/** One post in a list. Used by both Explore and My Posts. */
export function PostCard({ post, showStatus = false, actions }: PostCardProps) {
  const date = post.published_at ?? post.updated_at

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="text-lg leading-snug">
            <Link to={`/posts/${post.id}`} className="hover:underline">
              {post.title}
            </Link>
          </CardTitle>
          {showStatus && (
            <Badge variant={post.status === "published" ? "default" : "secondary"} className="shrink-0 capitalize">
              {post.status}
            </Badge>
          )}
        </div>
        <CardDescription className="flex items-center gap-2">
          <AuthorAvatar name={post.author.full_name} className="size-6" />
          <span>{post.author.full_name}</span>
          <span aria-hidden>·</span>
          <time dateTime={date}>{post.published_at ? formatDate(date) : `Edited ${formatDate(date)}`}</time>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{excerpt(post.content)}</p>
      </CardContent>
      {actions && <CardFooter className="flex flex-wrap gap-2">{actions}</CardFooter>}
    </Card>
  )
}
