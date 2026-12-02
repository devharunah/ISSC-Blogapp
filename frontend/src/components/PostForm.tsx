import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { FormField } from "@/components/FormField"
import { FormError } from "@/components/states"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { applyServerErrors } from "@/lib/errors"
import { postSchema, type PostValues } from "@/lib/schemas"
import type { PostInput, PostStatus } from "@/types/api"

interface PostFormProps {
  defaultValues?: PostValues
  /** Status of the post being edited; decides the button labels. */
  currentStatus?: PostStatus
  onSubmit: (data: PostInput) => Promise<unknown>
  onCancel?: () => void
}

/** Shared by Create Post and Edit Post. Two submit buttons: save as draft or publish. */
export function PostForm({ defaultValues = { title: "", content: "" }, currentStatus, onSubmit, onCancel }: PostFormProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const [pendingStatus, setPendingStatus] = useState<PostStatus | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PostValues>({ resolver: zodResolver(postSchema), defaultValues })

  const submitAs = (status: PostStatus) =>
    handleSubmit(async (values) => {
      setFormError(null)
      setPendingStatus(status)
      try {
        await onSubmit({ ...values, status })
      } catch (error) {
        setFormError(applyServerErrors(error, setError, ["title", "content"]))
      } finally {
        setPendingStatus(null)
      }
    })

  const isPublished = currentStatus === "published"

  return (
    <form onSubmit={submitAs(isPublished ? "published" : "draft")} noValidate>
      <FieldGroup>
        <FormError message={formError} />
        <FormField id="title" label="Title" registration={register("title")} error={errors.title}
          placeholder="A catchy title" maxLength={200} />
        <FormField id="content" label="Content" multiline registration={register("content")} error={errors.content}
          placeholder="Write your post…" className="min-h-64" />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {onCancel && (
            <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </Button>
          )}
          <Button type="button" variant="outline" onClick={submitAs("draft")} disabled={isSubmitting}>
            {pendingStatus === "draft" ? "Saving…" : isPublished ? "Unpublish & save as draft" : "Save draft"}
          </Button>
          <Button type="button" onClick={submitAs("published")} disabled={isSubmitting}>
            {pendingStatus === "published" ? "Publishing…" : isPublished ? "Update post" : "Publish"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
