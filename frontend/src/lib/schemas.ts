import { z } from "zod"

// Client-side validation mirrors the backend rules so users get instant
// feedback. The backend still validates everything (never trust the client).

const required = (label: string) => z.string().trim().min(1, `${label} is required`)

export const loginSchema = z.object({
  username: required("Username or email"),
  password: z.string().min(1, "Password is required"),
})

export const profileSchema = z.object({
  full_name: required("Full name").max(150),
  username: required("Username")
    .max(150)
    .regex(/^[\w.@+-]+$/, "Only letters, numbers and @ . + - _ are allowed"),
  email: required("Email").email("Enter a valid email address"),
})

export const registerSchema = profileSchema
  .extend({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirm_password: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirm_password, {
    path: ["confirm_password"],
    message: "Passwords do not match",
  })

export const postSchema = z.object({
  title: required("Title").max(200, "Title must be at most 200 characters"),
  content: required("Content"),
})

export type LoginValues = z.infer<typeof loginSchema>
export type RegisterValues = z.infer<typeof registerSchema>
export type ProfileValues = z.infer<typeof profileSchema>
export type PostValues = z.infer<typeof postSchema>
