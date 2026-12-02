import type { ComponentProps } from "react"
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
  const shared = {
    id,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
    ...registration,
  }

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {multiline ? (
        <Textarea {...(inputProps as ComponentProps<"textarea">)} {...shared} />
      ) : (
        <Input {...(inputProps as ComponentProps<"input">)} {...shared} />
      )}
      {description && !error && <FieldDescription>{description}</FieldDescription>}
      <FieldError id={`${id}-error`} errors={[error]} />
    </Field>
  )
}
