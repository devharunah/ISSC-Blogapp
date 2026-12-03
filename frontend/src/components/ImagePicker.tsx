import { ImagePlusIcon, Trash2Icon, UploadIcon } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { ACCEPTED_IMAGE_TYPES, checkImageFile } from "@/lib/images"
import { cn } from "@/lib/utils"
import type { ImageInput } from "@/types/api"


interface ImagePickerProps {
  label: string
  /** URL of the image already saved on the server, if any. */
  currentUrl?: string | null
  /** undefined = unchanged, File = new image, null = remove. */
  value: ImageInput | undefined
  onChange: (value: ImageInput | undefined) => void
  /** "cover" = wide 16:9 drop zone; "avatar" = small round preview. */
  variant?: "cover" | "avatar"
  error?: string
}

export function ImagePicker({ label, currentUrl, value, onChange, variant = "cover", error }: ImagePickerProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [objectUrl, setObjectUrl] = useState<string | null>(null)

  // Preview a newly picked file without uploading it; free the memory afterwards.
  useEffect(() => {
    if (!(value instanceof File)) {
      setObjectUrl(null)
      return
    }
    const url = URL.createObjectURL(value)
    setObjectUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [value])

  const previewUrl = value === null ? null : (objectUrl ?? currentUrl ?? null)
  const message = localError ?? error

  const pick = (file: File | undefined) => {
    if (!file) return
    const problem = checkImageFile(file)
    setLocalError(problem)
    if (!problem) onChange(file)
  }

  const remove = () => {
    setLocalError(null)
    // A file picked but not saved yet just goes back to the saved image.
    onChange(value instanceof File && currentUrl ? undefined : null)
    if (inputRef.current) inputRef.current.value = ""
  }

  const fileInput = (
    <input ref={inputRef} id={inputId} type="file" accept={ACCEPTED_IMAGE_TYPES.join(",")} className="sr-only"
      onChange={(e) => pick(e.target.files?.[0])} />
  )

  if (variant === "avatar") {
    return (
      <div className="flex items-center gap-4">
        <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border bg-muted">
          {previewUrl
            ? <img src={previewUrl} alt="" className="size-full object-cover" />
            : <ImagePlusIcon className="size-6 text-muted-foreground" aria-hidden />}
        </div>
        <div className="grid gap-2">
          <span className="text-sm font-medium">{label}</span>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
              <UploadIcon /> {previewUrl ? "Change photo" : "Upload photo"}
            </Button>
            {previewUrl && (
              <Button type="button" variant="ghost" size="sm" onClick={remove}><Trash2Icon /> Remove</Button>
            )}
          </div>
          {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
        </div>
        {fileInput}
      </div>
    )
  }

  return (
    <div className="group/picker grid gap-2">
      <span className="text-sm font-medium">{label} <span className="font-normal text-muted-foreground">(optional)</span></span>
      {previewUrl ? (
        <div className="relative overflow-hidden rounded-2xl border">
          <img src={previewUrl} alt="Cover preview" className="aspect-[16/9] w-full object-cover" />
          <div className="absolute right-3 bottom-3 flex gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={() => inputRef.current?.click()}>
              <UploadIcon /> Replace
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={remove}><Trash2Icon /> Remove</Button>
          </div>
        </div>
      ) : (
        <label htmlFor={inputId}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]) }}
          className={cn(
            "flex aspect-[16/6] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed",
            "text-center text-sm text-muted-foreground transition-colors hover:border-highlight/60 hover:bg-muted/60",
            // The real <input> is visually hidden; show its keyboard focus here.
            "group-has-[input:focus-visible]/picker:ring-3 group-has-[input:focus-visible]/picker:ring-ring/50",
            dragging && "border-highlight bg-muted",
          )}>
          <span className="grid size-11 place-items-center rounded-xl bg-brand text-brand-foreground">
            <ImagePlusIcon className="size-5" aria-hidden />
          </span>
          <span><span className="font-semibold text-foreground">Click to upload</span> or drag an image here</span>
          <span className="text-xs">JPG, PNG or WebP · up to 5 MB</span>
        </label>
      )}
      {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
      {fileInput}
    </div>
  )
}
