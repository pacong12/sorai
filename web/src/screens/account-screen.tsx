import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { useSessionUser } from "@/app/session"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ReviewCard } from "@/components/review-card"
import { UserAvatar } from "@/components/user-avatar"
import { api } from "@/lib/api"
import { m, messageText } from "@/lib/i18n"
import { ContactCard } from "./contact-card"

function ProfileCard() {
  const user = useSessionUser()
  return (
    <Card>
      <CardHeader>
        <CardTitle>{m.profile}</CardTitle>
        <CardDescription>{m.profileIntro}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <UserAvatar user={user} className="size-16" />
        <dl className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-x-4 gap-y-3 text-sm">
          <dt className="text-muted-foreground">{m.name}</dt>
          <dd className="[overflow-wrap:anywhere]">{user.name}</dd>
          <dt className="text-muted-foreground">{m.email}</dt>
          <dd className="flex flex-wrap items-center gap-2 [overflow-wrap:anywhere]">
            {user.email}
            <Badge variant={user.emailVerified ? "secondary" : "outline"}>{user.emailVerified ? m.verified : m.unverified}</Badge>
          </dd>
          <dt className="text-muted-foreground">{m.role}</dt>
          <dd>{m.roles[user.platformRole]}</dd>
        </dl>
      </CardContent>
    </Card>
  )
}

function PasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    const result = await api("/account/password", z.object({ ok: z.literal(true) }), { method: "POST", body: { currentPassword, newPassword } })
    setSaving(false)
    if (!result.ok) return setError(messageText(result.code))
    setError(null)
    setCurrentPassword("")
    setNewPassword("")
    toast.success(messageText("ok_password_changed"))
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>{m.changePassword}</CardTitle>
        <CardDescription>{m.changePasswordIntro}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit}>
          <FieldGroup>
            <Field data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor="current-password">{m.currentPassword}</FieldLabel>
              <Input id="current-password" type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
            </Field>
            <Field data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor="new-password">{m.newPassword}</FieldLabel>
              <Input id="new-password" type="password" autoComplete="new-password" required minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
              {error && <FieldError>{error}</FieldError>}
            </Field>
            <Field orientation="horizontal">
              <Button type="submit" disabled={saving}>
                {m.save}
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}

export function AccountScreen() {
  const user = useSessionUser()
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ProfileCard />
      {user.platformRole === "customer" && <ContactCard />}
      {user.platformRole === "customer" && <ReviewCard />}
      <PasswordCard />
    </div>
  )
}
