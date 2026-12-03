import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { CtaButton } from "@/components/CtaButton"
import { FormField } from "@/components/FormField"
import { ImagePicker } from "@/components/ImagePicker"
import { FormError } from "@/components/states"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { applyServerErrors, getFieldError } from "@/lib/errors"
import { postSchema, type PostValues } from "@/lib/schemas"
import type { ImageInput, PostInput, PostStatus } from "@/types/api"

interface PostFormProps {
  defaultValues?: PostValues
  /** Status of the post being edited; decides the button labels. */
  currentStatus?: PostStatus
  /** Cover already saved on the server (edit page). */
  currentCoverUrl?: string | null
  onSubmit: (data: PostInput) => Promise<unknown>
  onCancel?: () => void
}

/** Shared by Create Post and Edit Post. Two submit buttons: save as draft or publish. */
export function PostForm({ defaultValues = { title: "", content: "" }, currentStatus, currentCoverUrl, onSubmit, onCancel }: PostFormProps) {
  const [formError, setFormError] = useState<string | null>(null)
  // undefined = keep the saved cover, File = upload a new one, null = remove it.
  const [cover, setCover] = useState<ImageInput | undefined>(undefined)
  const [coverError, setCoverError] = useState<string | null>(null)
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
      setCoverError(null)
      setPendingStatus(status)
      try {
        await onSubmit({ ...values, status, ...(cover !== undefined && { cover_image: cover }) })
      } catch (error) {
        setCoverError(getFieldError(error, "cover_image"))
        setFormError(applyServerErrors(error, setError, ["title", "content", "cover_image"]))
      } finally {
        setPendingStatus(null)
      }
    })

  const isPublished = currentStatus === "published"

  return (
    <form onSubmit={submitAs(isPublished ? "published" : "draft")} noValidate>
      <FieldGroup>
        <FormError message={formError} />
        <ImagePicker label="Cover image" currentUrl={currentCoverUrl} value={cover}
          onChange={(value) => { setCover(value); setCoverError(null) }} error={coverError ?? undefined} />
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
          <CtaButton onClick={submitAs("published")} disabled={isSubmitting} size="md">
            {pendingStatus === "published" ? "Publishing…" : isPublished ? "Update post" : "Publish"}
          </CtaButton>
        </div>
      </FieldGroup>
    </form>
  )
}
