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
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Masuk</CardTitle>
          <CardDescription>Kelola undangan dan kartu ucapan Anda.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit}>
            <FieldGroup>
              <SocialButtons verb="Masuk" />
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input id="email" name="email" type="email" autoComplete="email" required />
              </Field>
              <Field>
                <div className="flex flex-wrap items-center gap-2">
                  <FieldLabel htmlFor="password">Kata sandi</FieldLabel>
                  <a href="/forgot-password" className="ml-auto text-sm underline-offset-4 hover:underline">
                    Lupa kata sandi?
                  </a>
                </div>
                <Input id="password" name="password" type="password" autoComplete="current-password" required />
              </Field>
              {error && <FieldError>{error}</FieldError>}
              <Field>
                <Button type="submit" disabled={pending}>
                  {pending ? "Memproses…" : "Masuk"}
                </Button>
                <FieldDescription className="text-center">
                  Belum punya akun? <Link to="/register">Daftar</Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
