import { useNavigate, useParams } from "react-router-dom"
import { toast } from "sonner"

import { PageHeader } from "@/components/Layout"
import { PostForm } from "@/components/PostForm"
import { EmptyState, ErrorState } from "@/components/states"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/context/auth-context"
import { useCreatePost, usePost, useUpdatePost } from "@/hooks/use-posts"
import type { PostInput } from "@/types/api"

export function CreatePostPage() {
  const navigate = useNavigate()
  const createPost = useCreatePost()

  const handleSubmit = async (data: PostInput) => {
    const post = await createPost.mutateAsync(data)
    toast.success(post.status === "published" ? "Post published!" : "Draft saved.")
    navigate(post.status === "published" ? `/posts/${post.id}` : "/my-posts?status=draft")
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Write a post" description="Save it as a draft or publish it right away." />
      <Card><CardContent><PostForm onSubmit={handleSubmit} onCancel={() => navigate(-1)} /></CardContent></Card>
    </div>
  )
}

export function EditPostPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: post, isPending, isError, error, refetch } = usePost(id)
  const updatePost = useUpdatePost(id)

  if (isPending) return <Skeleton className="mx-auto h-96 max-w-3xl" />
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />
  if (post.author.id !== user?.id) {
    return <EmptyState title="You can't edit this post" description="Only the author can edit a post." />
  }

  const handleSubmit = async (data: PostInput) => {
    const updated = await updatePost.mutateAsync(data)
    toast.success("Post updated.")
    navigate(updated.status === "published" ? `/posts/${updated.id}` : "/my-posts")
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Edit post" />
      <Card>
        <CardContent>
          <PostForm
            defaultValues={{ title: post.title, content: post.content }}
            currentStatus={post.status}
            currentCoverUrl={post.cover_image}
            onSubmit={handleSubmit}
            onCancel={() => navigate(-1)}
          />
        </CardContent>
      </Card>
    </div>
  )
}
