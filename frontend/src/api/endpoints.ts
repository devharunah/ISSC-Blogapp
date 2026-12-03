import { api } from "@/api/client"
import type {
  AuthorStats,
  AuthTokens,
  Paginated,
  Post,
  PostInput,
  PostQueryParams,
  ProfileInput,
  RegisterInput,
  User,
} from "@/types/api"

/**
 * JSON normally; multipart/form-data as soon as a new image File is included
 * (JSON can't carry files). Removing an image (null) works in plain JSON.
 */
function toBody(data: object): object | FormData {
  const entries = Object.entries(data).filter(([, value]) => value !== undefined)
  if (!entries.some(([, value]) => value instanceof File)) return Object.fromEntries(entries)
  const form = new FormData()
  for (const [key, value] of entries) {
    if (value !== null) form.append(key, value instanceof File ? value : String(value))
  }
  return form
}

/** Drop empty values so we don't send `?search=&author=`. */
function clean(params: PostQueryParams) {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ""))
}

export const authApi = {
  register: (data: RegisterInput) =>
    api.post<{ user: User } & AuthTokens>("/auth/register/", data).then((r) => r.data),
  login: (username: string, password: string) =>
    api.post<AuthTokens>("/auth/login/", { username, password }).then((r) => r.data),
  logout: (refresh: string) => api.post("/auth/logout/", { refresh }),
  me: () => api.get<User>("/auth/me/").then((r) => r.data),
  updateMe: (data: Partial<ProfileInput>) => api.patch<User>("/auth/me/", toBody(data)).then((r) => r.data),
}

export const postsApi = {
  list: (params: PostQueryParams) =>
    api.get<Paginated<Post>>("/posts/", { params: clean(params) }).then((r) => r.data),
  mine: (params: PostQueryParams) =>
    api.get<Paginated<Post>>("/posts/mine/", { params: clean(params) }).then((r) => r.data),
  get: (id: number) => api.get<Post>(`/posts/${id}/`).then((r) => r.data),
  create: (data: PostInput) => api.post<Post>("/posts/", toBody(data)).then((r) => r.data),
  update: (id: number, data: Partial<PostInput>) => api.patch<Post>(`/posts/${id}/`, toBody(data)).then((r) => r.data),
  remove: (id: number) => api.delete(`/posts/${id}/`),
  publish: (id: number) => api.post<Post>(`/posts/${id}/publish/`).then((r) => r.data),
  unpublish: (id: number) => api.post<Post>(`/posts/${id}/unpublish/`).then((r) => r.data),
}

export const authorsApi = {
  list: () => api.get<AuthorStats[]>("/authors/").then((r) => r.data),
  top: () => api.get<AuthorStats[]>("/authors/top/").then((r) => r.data),
}
