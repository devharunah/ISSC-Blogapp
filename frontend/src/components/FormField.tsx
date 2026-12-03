import { EyeIcon, EyeOffIcon } from "lucide-react"
import { useState, type ComponentProps } from "react"
import type { FieldError as RHFFieldError, UseFormRegisterReturn } from "react-hook-form"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

interface FormFieldProps {
  id: string
  label: string
  registration: UseFormRegisterReturn
  error?: RHFFieldError
  description?: string
  multiline?: boolean
}

type InputProps = Omit<ComponentProps<"input">, "id"> & Omit<ComponentProps<"textarea">, "id">

/**
 * Label + input (or textarea) + validation message, wired to react-hook-form.
 * Every form in the app is built from this one component.
 * Password inputs get a show/hide toggle automatically.
 */
export function FormField({
  id,
  label,
  registration,
  error,
  description,
  multiline = false,
  ...inputProps
}: FormFieldProps & Partial<InputProps>) {
  const [revealed, setRevealed] = useState(false)
  const shared = {
    id,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
    ...registration,
  }
  const isPassword = !multiline && inputProps.type === "password"

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {multiline ? (
        <Textarea {...(inputProps as ComponentProps<"textarea">)} {...shared} />
      ) : isPassword ? (
        <div className="relative">
          <Input {...(inputProps as ComponentProps<"input">)} {...shared}
            type={revealed ? "text" : "password"} className="pr-12" />
          <button type="button" onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? "Hide password" : "Show password"} aria-pressed={revealed} aria-controls={id}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
            {revealed ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
          </button>
        </div>
      ) : (
        <Input {...(inputProps as ComponentProps<"input">)} {...shared} />
      )}
      {description && !error && <FieldDescription>{description}</FieldDescription>}
      <FieldError id={`${id}-error`} errors={[error]} />
    </Field>
  )
}
