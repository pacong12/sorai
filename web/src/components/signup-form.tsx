import { cn } from "cn"
import { useState, type FormEvent } from "react"
import { Link } from "react-router"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Buat akun</CardTitle>
          <CardDescription>Gratis untuk halaman pertama Anda.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit}>
            <FieldGroup>
              <SocialButtons verb="Daftar" />
              <Field>
                <FieldLabel htmlFor="name">Nama</FieldLabel>
                <Input id="name" name="name" type="text" autoComplete="name" maxLength={80} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input id="email" name="email" type="email" autoComplete="email" required />
              </Field>
              <Field>
                <Field className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="password">Kata sandi</FieldLabel>
                    <Input id="password" name="password" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} required />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="confirm-password">Ulangi kata sandi</FieldLabel>
                    <Input
                      id="confirm-password"
                      name="confirmPassword"
                      type="password"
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
                <Button type="submit" disabled={pending}>
                  {pending ? "Memproses…" : "Daftar"}
                </Button>
                <FieldDescription className="text-center">
                  Sudah punya akun? <Link to="/login">Masuk</Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
