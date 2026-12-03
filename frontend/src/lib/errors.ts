import { isAxiosError } from "axios"
import type { FieldValues, Path, UseFormSetError } from "react-hook-form"

type DrfErrorBody = Record<string, string[] | string>

/** Turn any thrown error into one human-readable sentence. */
export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (isAxiosError(error)) {
    if (!error.response) return "Can't reach the server. Is the API running?"
    const data = error.response.data as DrfErrorBody | undefined
    if (data && typeof data === "object") {
      const first = data.detail ?? data.non_field_errors ?? Object.values(data)[0]
      if (first) return Array.isArray(first) ? first[0] : String(first)
    }
    if (error.response.status === 404) return "Not found."
  }
  return fallback
}

/**
 * Copy DRF field errors ({"email": ["already registered"]}) onto the matching
 * react-hook-form fields. Returns a message for errors that don't map to a field.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly string[],
): string | null {
  if (!isAxiosError(error) || error.response?.status !== 400) return getErrorMessage(error)

  const data = (error.response.data ?? {}) as DrfErrorBody
  let unmatched: string | null = null
  for (const [key, value] of Object.entries(data)) {
    const message = Array.isArray(value) ? value[0] : String(value)
    if (fields.includes(key)) setError(key as Path<T>, { type: "server", message })
    else unmatched ??= message
  }
  return unmatched
}

/** The first DRF validation message for one field, e.g. "cover_image", or null. */
export function getFieldError(error: unknown, field: string): string | null {
  if (!isAxiosError(error) || error.response?.status !== 400) return null
  const value = (error.response.data as DrfErrorBody | undefined)?.[field]
  if (!value) return null
  return Array.isArray(value) ? value[0] : String(value)
}
