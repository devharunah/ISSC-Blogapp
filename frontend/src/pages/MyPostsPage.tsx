import { EyeIcon, EyeOffIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { Link, useSearchParams } from "react-router-dom"
import { toast } from "sonner"

import { ConfirmDialog } from "@/components/ConfirmDialog"
import { CtaButton } from "@/components/CtaButton"
import { PageHeader } from "@/components/Layout"
import { PaginationBar } from "@/components/PaginationBar"
import { PostCard } from "@/components/PostCard"
import { EmptyState, ErrorState, PostListSkeleton } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useDeletePost, useMyPosts, useTogglePublish } from "@/hooks/use-posts"
import { getErrorMessage } from "@/lib/errors"
import type { Post, PostStatus } from "@/types/api"

type Tab = "all" | PostStatus

export function MyPostsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get("status") as Tab | null) ?? "all"
  const page = Number(searchParams.get("page") ?? 1)

  const posts = useMyPosts({ status: tab === "all" ? undefined : tab, page, ordering: "-created_at" })

  const changeTab = (value: string) => setSearchParams(value === "all" ? {} : { status: value })
  const changePage = (next: number) =>
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev)
      params.set("page", String(next))
      return params
    })

  return (
    <>
      <PageHeader
        title="My posts"
        description="Manage your drafts and published posts."
        actions={<CtaButton to="/posts/new" icon={PlusIcon} size="md">New post</CtaButton>}
      />

      <Tabs value={tab} onValueChange={changeTab} className="mb-6">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="published">Published</TabsTrigger>
          <TabsTrigger value="draft">Drafts</TabsTrigger>
        </TabsList>
      </Tabs>

      {posts.isPending ? (
        <PostListSkeleton />
      ) : posts.isError ? (
        <ErrorState error={posts.error} onRetry={() => posts.refetch()} />
      ) : posts.data.results.length === 0 ? (
        <EmptyState
          title={tab === "draft" ? "No drafts" : tab === "published" ? "Nothing published yet" : "You haven't written anything yet"}
          description="Your posts will show up here."
          action={<CtaButton to="/posts/new" size="md">Write your first post</CtaButton>}
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2">
            {posts.data.results.map((post) => (
              <PostCard key={post.id} post={post} showStatus actions={<PostActions post={post} />} />
            ))}
          </div>
          <PaginationBar page={posts.data.page} totalPages={posts.data.total_pages} onPageChange={changePage} />
        </>
      )}
    </>
  )
}

function PostActions({ post }: { post: Post }) {
  const togglePublish = useTogglePublish()
  const deletePost = useDeletePost()
  const isPublished = post.status === "published"

  const handleToggle = () =>
    togglePublish.mutate(
      { id: post.id, publish: !isPublished },
      {
        onSuccess: () => toast.success(isPublished ? "Moved back to drafts." : "Post published!"),
        onError: (error) => toast.error(getErrorMessage(error)),
      },
    )

  const handleDelete = () =>
    deletePost.mutate(post.id, {
      onSuccess: () => toast.success("Post deleted."),
      onError: (error) => toast.error(getErrorMessage(error)),
    })

  return (
    <>
      <Button asChild variant="outline" size="sm">
        <Link to={`/posts/${post.id}/edit`}><PencilIcon /> Edit</Link>
      </Button>
      <Button variant="outline" size="sm" onClick={handleToggle} disabled={togglePublish.isPending}>
        {isPublished ? <><EyeOffIcon /> Unpublish</> : <><EyeIcon /> Publish</>}
      </Button>
      <ConfirmDialog
        title="Delete this post?"
        description={`"${post.title}" will be permanently deleted. This can't be undone.`}
        onConfirm={handleDelete}
        trigger={
          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" disabled={deletePost.isPending}>
            <Trash2Icon /> Delete
          </Button>
        }
      />
    </>
  )
}
