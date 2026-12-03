import { FeatherIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router-dom"

import { AuthorAvatar } from "@/components/AuthorAvatar"
import { Badge } from "@/components/ui/badge"
import { excerpt, formatDate, readingTime } from "@/lib/format"
import type { Post } from "@/types/api"

interface PostCardProps {
  post: Post
  /** Show Draft/Published badge (used on "My posts"). */
  showStatus?: boolean
  /** Extra buttons, e.g. edit / delete on "My posts". */
  actions?: ReactNode
}

/** One post in a list: cover, title, excerpt, author. Used by Explore and My Posts. */
export function PostCard({ post, showStatus = false, actions }: PostCardProps) {
  const date = post.published_at ?? post.updated_at
  const href = `/posts/${post.id}`

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border bg-card shadow-xs transition-shadow hover:shadow-lg">
      <div className="relative aspect-[16/9] overflow-hidden bg-muted">
        {post.cover_image ? (
          <img src={post.cover_image} alt="" loading="lazy" decoding="async"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          // No cover: a calm branded placeholder keeps the grid even.
          <div className="grid size-full place-items-center bg-gradient-to-br from-highlight/20 via-brand/10 to-primary/10">
            <FeatherIcon className="size-8 text-highlight/70" aria-hidden />
          </div>
        )}
        {showStatus && (
          <Badge variant={post.status === "published" ? "default" : "secondary"}
            className="absolute top-3 left-3 capitalize shadow-sm">
            {post.status}
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <h2 className="text-lg leading-snug sm:text-xl">
          {/* The ::after stretches the link over the whole card, so the card is one big target. */}
          <Link to={href} className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-3 focus-visible:after:ring-ring/60 group-hover:text-highlight">
            {post.title}
          </Link>
        </h2>
        <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">{excerpt(post.content)}</p>

        <div className="mt-auto flex items-center gap-2.5 pt-2 text-sm">
          <AuthorAvatar name={post.author.full_name} src={post.author.avatar} className="size-7" />
          <span className="truncate font-medium">{post.author.full_name}</span>
          <span className="ml-auto shrink-0 text-xs text-muted-foreground">
            <time dateTime={date}>{post.published_at ? formatDate(date) : `Edited ${formatDate(date)}`}</time>
            <span aria-hidden> · </span>{readingTime(post.content)}
          </span>
        </div>

        {/* Raised above the stretched link so these stay clickable. */}
        {actions && <div className="relative z-10 flex flex-wrap gap-2 border-t pt-4">{actions}</div>}
      </div>
    </article>
  )
}
