import { Link, Route, Routes } from "react-router-dom"

import { Layout } from "@/components/Layout"
import { GuestRoute, ProtectedRoute } from "@/components/ProtectedRoute"
import { EmptyState } from "@/components/states"
import { Button } from "@/components/ui/button"
import { LoginPage, RegisterPage } from "@/pages/AuthPages"
import { ExplorePage } from "@/pages/ExplorePage"
import { MyPostsPage } from "@/pages/MyPostsPage"
import { PostDetailPage } from "@/pages/PostDetailPage"
import { CreatePostPage, EditPostPage } from "@/pages/PostEditorPages"
import { ProfilePage } from "@/pages/ProfilePage"

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Public */}
        <Route index element={<ExplorePage />} />
        <Route path="posts/:id" element={<PostDetailPage />} />

        {/* Only for logged-out visitors */}
        <Route element={<GuestRoute />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
        </Route>

        {/* Requires login */}
        <Route element={<ProtectedRoute />}>
          <Route path="my-posts" element={<MyPostsPage />} />
          <Route path="posts/new" element={<CreatePostPage />} />
          <Route path="posts/:id/edit" element={<EditPostPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        <Route path="*" element={
          <EmptyState title="Page not found" action={<Button asChild variant="outline"><Link to="/">Go home</Link></Button>} />
        } />
      </Route>
    </Routes>
  )
}
