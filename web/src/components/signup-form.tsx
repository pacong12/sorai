import { cn } from "cn"
import { useState, type FormEvent } from "react"
import { Link } from "react-router"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { CheckboxField } from "@/components/form-fields"
import { AuthHeading } from "@/components/auth-heading"
import { PasswordInput } from "@/components/password-input"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SocialButtons } from "@/components/social-buttons"
import { api } from "@/lib/api"
import { m, messageText, site } from "@/lib/i18n"

const MIN_PASSWORD = 8

/** The sentence with the names of both pages as links, wherever the language puts them. */
function Agreement() {
  return m.agreeToTerms.split(/(\{terms\}|\{privacy\})/).map((part) => {
    if (part === "{terms}") return <a key={part} href="/terms" target="_blank">{site.legal.terms}</a>
    if (part === "{privacy}") return <a key={part} href="/privacy" target="_blank">{site.legal.privacy}</a>
    return part
  })
}

export function SignupForm({ className, ...props }: React.ComponentProps<"div">) {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get("password") ?? "")
    if (password !== String(form.get("confirmPassword") ?? "")) {
      setError(messageText("password_mismatch"))
      return
    }
    setPending(true)
    const result = await api("/auth/register", z.unknown(), {
      method: "POST",
      body: { name: String(form.get("name") ?? ""), email: String(form.get("email") ?? ""), password, wantsNews: form.has("wantsNews") },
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
      <AuthHeading title={m.signupTitle} description={m.signupIntro} />
          <form onSubmit={submit}>
            <FieldGroup>
              <SocialButtons />
              <Field>
                <FieldLabel htmlFor="name">{m.name}</FieldLabel>
                <Input id="name" name="name" type="text" autoComplete="name" maxLength={80} className="h-11" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="email">{m.email}</FieldLabel>
                <Input id="email" name="email" type="email" autoComplete="email" className="h-11" required />
              </Field>
              <Field>
                <Field className="gap-4">
                  <Field>
                    <FieldLabel htmlFor="password">{m.password}</FieldLabel>
                    <PasswordInput id="password" name="password" autoComplete="new-password" minLength={MIN_PASSWORD} required />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="confirm-password">{m.repeatPassword}</FieldLabel>
                    <PasswordInput
                      id="confirm-password"
                      name="confirmPassword"
                      autoComplete="new-password"
                      minLength={MIN_PASSWORD}
                      required
                    />
                  </Field>
                </Field>
                <FieldDescription>{m.passwordLength(MIN_PASSWORD)}</FieldDescription>
              </Field>
              <CheckboxField label={m.newsChoice} name="wantsNews" />
              {error && <FieldError>{error}</FieldError>}
              <Field>
                <Button type="submit" size="lg" className="h-11 text-base" disabled={pending}>
                  {pending ? m.processing : m.signup}
                </Button>
                <FieldDescription className="text-center">
                  <Agreement />
                </FieldDescription>
                <FieldDescription className="text-center">
                  {m.haveAccount} <Link to="/login">{m.login}</Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
    </div>
  )
}
