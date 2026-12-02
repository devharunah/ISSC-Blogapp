import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { authApi } from "@/api/endpoints"
import { AuthorAvatar } from "@/components/AuthorAvatar"
import { FormField } from "@/components/FormField"
import { PageHeader } from "@/components/Layout"
import { FormError } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { useAuth } from "@/context/auth-context"
import { queryKeys } from "@/hooks/use-posts"
import { applyServerErrors } from "@/lib/errors"
import { formatDate } from "@/lib/format"
import { profileSchema, type ProfileValues } from "@/lib/schemas"

const PROFILE_FIELDS = ["full_name", "username", "email"] as const

export function ProfilePage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [formError, setFormError] = useState<string | null>(null)

  const { register, handleSubmit, setError, reset, formState: { errors, isDirty, isSubmitting } } =
    useForm<ProfileValues>({
      resolver: zodResolver(profileSchema),
      values: user ? { full_name: user.full_name, username: user.username, email: user.email } : undefined,
    })

  const updateProfile = useMutation({
    mutationFn: authApi.updateMe,
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.me, updated) // navbar etc. update instantly
      queryClient.invalidateQueries({ queryKey: queryKeys.posts }) // author names in cached posts
      queryClient.invalidateQueries({ queryKey: queryKeys.authors })
    },
  })

  if (!user) return null

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await updateProfile.mutateAsync(values)
      toast.success("Profile updated.")
    } catch (error) {
      setFormError(applyServerErrors(error, setError, PROFILE_FIELDS))
    }
  })

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="My profile" />

      <Card className="mb-6">
        <CardContent className="flex items-center gap-4">
          <AuthorAvatar name={user.full_name} className="size-14 text-lg" />
          <div>
            <p className="text-lg font-semibold">{user.full_name}</p>
            <p className="text-sm text-muted-foreground">@{user.username} · {user.email}</p>
            <p className="text-xs text-muted-foreground">Member since {formatDate(user.created_at)}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Edit details</CardTitle>
          <CardDescription>Your name and username are shown on your posts. Your email stays private.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} noValidate>
            <FieldGroup>
              <FormError message={formError} />
              <FormField id="full_name" label="Full name" registration={register("full_name")} error={errors.full_name} />
              <FormField id="username" label="Username" registration={register("username")} error={errors.username} />
              <FormField id="email" label="Email" type="email" registration={register("email")} error={errors.email} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" disabled={!isDirty || isSubmitting} onClick={() => reset()}>
                  Reset
                </Button>
                <Button type="submit" disabled={!isDirty || isSubmitting}>
                  {isSubmitting ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
