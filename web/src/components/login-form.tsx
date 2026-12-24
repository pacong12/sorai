import { cn } from "cn"
import { useState, type FormEvent } from "react"
import { Link } from "react-router"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { AuthHeading } from "@/components/auth-heading"
import { PasswordInput } from "@/components/password-input"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SocialButtons } from "@/components/social-buttons"
import { api } from "@/lib/api"
import { m, messageText } from "@/lib/i18n"

export function LoginForm({ className, ...props }: React.ComponentProps<"div">) {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPending(true)
    const result = await api("/auth/login", z.unknown(), {
      method: "POST",
      body: { email: String(form.get("email") ?? ""), password: String(form.get("password") ?? "") },
      keepOn401: true,
    })
    if (result.ok) {
      window.location.assign("/app/")
      return
    }
    setPending(false)
    setError(messageText(result.code))
  }

  return (
    <div className={cn("flex flex-col gap-8", className)} {...props}>
      <AuthHeading title={m.login} description={m.loginIntro} />
          <form onSubmit={submit}>
            <FieldGroup>
              <SocialButtons />
              <Field>
                <FieldLabel htmlFor="email">{m.email}</FieldLabel>
                <Input id="email" name="email" type="email" autoComplete="email" className="h-11" required />
              </Field>
              <Field>
                <div className="flex flex-wrap items-center gap-2">
                  <FieldLabel htmlFor="password">{m.password}</FieldLabel>
                  <a href="/forgot-password" className="ms-auto text-sm underline-offset-4 hover:underline">
                    {m.forgotPassword}
                  </a>
                </div>
                <PasswordInput id="password" name="password" autoComplete="current-password" required />
              </Field>
              {error && <FieldError>{error}</FieldError>}
              <Field>
                <Button type="submit" size="lg" className="h-11 text-base" disabled={pending}>
                  {pending ? m.processing : m.login}
                </Button>
                <FieldDescription className="text-center">
                  {m.noAccount} <Link to="/register">{m.signup}</Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
    </div>
  )
}
