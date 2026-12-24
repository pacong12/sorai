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
import { messageText } from "@/lib/messages"

const MIN_PASSWORD = 8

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
      body: { name: String(form.get("name") ?? ""), email: String(form.get("email") ?? ""), password },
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
      <AuthHeading title="Buat akun" description="Gratis untuk halaman pertama Anda." />
          <form onSubmit={submit}>
            <FieldGroup>
              <SocialButtons verb="Daftar" />
              <Field>
                <FieldLabel htmlFor="name">Nama</FieldLabel>
                <Input id="name" name="name" type="text" autoComplete="name" maxLength={80} className="h-11" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input id="email" name="email" type="email" autoComplete="email" className="h-11" required />
              </Field>
              <Field>
                <Field className="gap-4">
                  <Field>
                    <FieldLabel htmlFor="password">Kata sandi</FieldLabel>
                    <PasswordInput id="password" name="password" autoComplete="new-password" minLength={MIN_PASSWORD} required />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="confirm-password">Ulangi kata sandi</FieldLabel>
                    <PasswordInput
                      id="confirm-password"
                      name="confirmPassword"
                      autoComplete="new-password"
                      minLength={MIN_PASSWORD}
                      required
                    />
                  </Field>
                </Field>
                <FieldDescription>Minimal {MIN_PASSWORD} karakter.</FieldDescription>
              </Field>
              {error && <FieldError>{error}</FieldError>}
              <Field>
                <Button type="submit" size="lg" className="h-11 text-base" disabled={pending}>
                  {pending ? "Memproses…" : "Daftar"}
                </Button>
                <FieldDescription className="text-center">
                  Sudah punya akun? <Link to="/login">Masuk</Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
    </div>
  )
}
