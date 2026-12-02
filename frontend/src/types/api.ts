// Shapes of the JSON the Django API returns. Keep in sync with the serializers.

export type PostStatus = "draft" | "published"

export interface User {
  id: number
  full_name: string
  username: string
  email: string
  created_at: string
  updated_at: string
}

export interface Author {
  id: number
  username: string
  full_name: string
}

export interface AuthorStats extends Author {
  published_post_count: number
}

export interface Post {
  id: number
  title: string
  content: string
  status: PostStatus
  author: Author
  created_at: string
  updated_at: string
  published_at: string | null
}

export interface Paginated<T> {
  count: number
  total_pages: number
  page: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface AuthTokens {
  access: string
  refresh: string
}

/** Query-string params accepted by GET /posts/ and /posts/mine/. */
export interface PostQueryParams {
  page?: number
  search?: string
  author?: string
  status?: PostStatus
  ordering?: "published_at" | "-published_at" | "created_at" | "-created_at"
  published_after?: string
  published_before?: string
}

export interface PostInput {
  title: string
  content: string
  status: PostStatus
}

export interface RegisterInput {
  full_name: string
  username: string
  email: string
  password: string
  confirm_password: string
}

export type ProfileInput = Pick<User, "full_name" | "username" | "email">
