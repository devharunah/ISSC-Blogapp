import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { authorsApi, postsApi } from "@/api/endpoints"
import type { PostInput, PostQueryParams } from "@/types/api"

/**
 * Central list of cache keys. Every key starts with "posts" or "authors" so a
 * mutation can invalidate a whole family at once (e.g. all post lists).
 */
export const queryKeys = {
  me: ["me"] as const,
  posts: ["posts"] as const,
  feed: (params: PostQueryParams) => ["posts", "feed", params] as const,
  mine: (params: PostQueryParams) => ["posts", "mine", params] as const,
  post: (id: number) => ["posts", "detail", id] as const,
  authors: ["authors"] as const,
  topAuthors: ["authors", "top"] as const,
}

// ---- Queries (reading data) -------------------------------------------------

export function usePublishedPosts(params: PostQueryParams) {
  return useQuery({
    queryKey: queryKeys.feed(params),
    queryFn: () => postsApi.list(params),
    placeholderData: keepPreviousData, // keep old page visible while the next loads
  })
}

export function useMyPosts(params: PostQueryParams) {
  return useQuery({
    queryKey: queryKeys.mine(params),
    queryFn: () => postsApi.mine(params),
    placeholderData: keepPreviousData,
  })
}

export function usePost(id: number) {
  return useQuery({
    queryKey: queryKeys.post(id),
    queryFn: () => postsApi.get(id),
    enabled: Number.isFinite(id),
  })
}

export function useAuthors() {
  return useQuery({ queryKey: queryKeys.authors, queryFn: authorsApi.list, staleTime: 60_000 })
}

export function useTopAuthors() {
  return useQuery({ queryKey: queryKeys.topAuthors, queryFn: authorsApi.top, staleTime: 60_000 })
}

// ---- Mutations (changing data) ----------------------------------------------

/** After any write, mark post lists and author stats as stale so they refetch. */
function useInvalidatePosts() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.posts }),
      queryClient.invalidateQueries({ queryKey: queryKeys.authors }),
    ])
}

export function useCreatePost() {
  const invalidate = useInvalidatePosts()
  return useMutation({ mutationFn: (data: PostInput) => postsApi.create(data), onSuccess: invalidate })
}

export function useUpdatePost(id: number) {
  const invalidate = useInvalidatePosts()
  return useMutation({ mutationFn: (data: Partial<PostInput>) => postsApi.update(id, data), onSuccess: invalidate })
}

export function useDeletePost() {
  const invalidate = useInvalidatePosts()
  return useMutation({ mutationFn: (id: number) => postsApi.remove(id), onSuccess: invalidate })
}

export function useTogglePublish() {
  const invalidate = useInvalidatePosts()
  return useMutation({
    mutationFn: ({ id, publish }: { id: number; publish: boolean }) =>
      publish ? postsApi.publish(id) : postsApi.unpublish(id),
    onSuccess: invalidate,
  })
}
