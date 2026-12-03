import { zodResolver } from "@hookform/resolvers/zod"
import { FeatherIcon } from "lucide-react"
import { useState, type ReactNode } from "react"
import { useForm } from "react-hook-form"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { CtaButton } from "@/components/CtaButton"
import { FormField } from "@/components/FormField"
import { FormError } from "@/components/states"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { useAuth } from "@/context/auth-context"
import { applyServerErrors, getErrorMessage } from "@/lib/errors"
import { loginSchema, registerSchema, type LoginValues, type RegisterValues } from "@/lib/schemas"

function AuthCard({ title, description, children, footer }: {
  title: string
  description: string
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-6 pt-4 sm:pt-10">
      <span className="grid size-12 place-items-center rounded-2xl bg-brand text-brand-foreground">
        <FeatherIcon className="size-6" />
      </span>
      <Card className="w-full rounded-3xl">
        <CardHeader>
          <CardTitle className="text-2xl font-extrabold">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
        <CardFooter className="justify-center text-sm text-muted-foreground">{footer}</CardFooter>
      </Card>
    </div>
  )
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = handleSubmit(async ({ username, password }) => {
    setFormError(null)
    try {
      await login(username, password)
      toast.success("Welcome back!")
      // Return to the page that sent us here (see ProtectedRoute), else home.
      navigate((location.state as { from?: string } | null)?.from ?? "/", { replace: true })
    } catch (error) {
      setFormError(getErrorMessage(error, "Invalid username or password."))
    }
  })

  return (
    <AuthCard title="Log in" description="Welcome back! Log in with your username or email."
      footer={<span>No account yet? <Link to="/register" className="font-medium text-foreground underline">Sign up</Link></span>}>
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <FormError message={formError} />
          <FormField id="username" label="Username or email" autoComplete="username"
            registration={register("username")} error={errors.username} />
          <FormField id="password" label="Password" type="password" autoComplete="current-password"
            registration={register("password")} error={errors.password} />
          <CtaButton type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? "Logging in…" : "Log in"}
          </CtaButton>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}

const REGISTER_FIELDS = ["full_name", "username", "email", "password", "confirm_password"] as const

export function RegisterPage() {
  const { register: registerUser } = useAuth()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await registerUser(values)
      toast.success("Account created. Welcome!")
      navigate("/", { replace: true })
    } catch (error) {
      // e.g. {"email": ["This email is already registered."]} -> shown under the email input
      setFormError(applyServerErrors(error, setError, REGISTER_FIELDS))
    }
  })

  return (
    <AuthCard title="Create an account" description="Start writing and sharing your posts."
      footer={<span>Already have an account? <Link to="/login" className="font-medium text-foreground underline">Log in</Link></span>}>
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <FormError message={formError} />
          <FormField id="full_name" label="Full name" autoComplete="name"
            registration={register("full_name")} error={errors.full_name} />
          <FormField id="username" label="Username" autoComplete="username"
            registration={register("username")} error={errors.username} />
          <FormField id="email" label="Email" type="email" autoComplete="email"
            registration={register("email")} error={errors.email} />
          <FormField id="password" label="Password" type="password" autoComplete="new-password"
            description="At least 8 characters, not too common."
            registration={register("password")} error={errors.password} />
          <FormField id="confirm_password" label="Confirm password" type="password" autoComplete="new-password"
            registration={register("confirm_password")} error={errors.confirm_password} />
          <CtaButton type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? "Creating account…" : "Create account"}
          </CtaButton>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}
