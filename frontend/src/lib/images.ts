// Same rules as the backend (config/images.py); the server still re-checks.
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/** Returns an error message, or null when the file is acceptable. */
export function checkImageFile(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return "Please choose a JPG, PNG or WebP image."
  if (file.size > MAX_IMAGE_BYTES) return "Image must be 5 MB or smaller."
  return null
}
