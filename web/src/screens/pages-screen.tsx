import { OCCASIONS, type Occasion } from "@domain/occasions"
import { useCallback, useEffect, useState, type FormEvent } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { useSessionUser } from "@/app/session"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "@/lib/api"
import { m, messageText, occasionName, site } from "@/lib/i18n"
import { PageStatusBadge } from "@/components/page-status-badge"
import { Link, useNavigate } from "react-router"

const pageSchema = z.object({
  id: z.number(),
  slug: z.string(),
  kind: z.enum(["invitation", "card"]),
  occasion: z.string(),
  status: z.enum(["draft", "published", "archived", "suspended"]),
  title: z.string(),
  updatedAt: z.string(),
})
const pagesSchema = z.object({ pages: z.array(pageSchema) })
const createdSchema = z.object({ id: z.number() })
type PageSummary = z.infer<typeof pageSchema>

const isOccasion = (value: string): value is Occasion => Object.hasOwn(OCCASIONS, value)
const occasionEntries = Object.keys(OCCASIONS)
  .filter(isOccasion)
  .map((key) => [key, OCCASIONS[key]] as const)
const OCCASION_GROUPS = [
  { kind: "invitation", label: site.kindInvitation },
  { kind: "card", label: site.kindCard },
] as const

function VerifyEmailAlert() {
  const user = useSessionUser()
  const [sending, setSending] = useState(false)
  if (user.emailVerified) return null
  const resend = async () => {
    setSending(true)
    const result = await api("/account/verification", z.object({ ok: z.literal(true) }), { method: "POST" })
    setSending(false)
    if (result.ok) toast.success(messageText("ok_verification_sent"))
    else toast.error(messageText(result.code))
  }
  return (
    <Alert>
      <AlertTitle>{m.verifyTitle}</AlertTitle>
      <AlertDescription>{m.verifyIntro}</AlertDescription>
      <AlertAction>
        <Button size="sm" variant="outline" disabled={sending} onClick={resend}>
          {m.resendLink}
        </Button>
      </AlertAction>
    </Alert>
  )
}

function NewPageDialog() {
  const navigate = useNavigate()
  const [occasion, setOccasion] = useState<Occasion>("wedding")
  const [slug, setSlug] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    const result = await api("/pages", createdSchema, { method: "POST", body: { occasion, slug } })
    setSaving(false)
    if (result.ok) navigate(`/pages/${result.data.id}`)
    else setError(messageText(result.code))
  }
  return (
    <Dialog>
      <DialogTrigger render={<Button />}>{m.newPage}</DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>{m.newPage}</DialogTitle>
            <DialogDescription>{m.newPageIntro}</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="occasion">{m.occasion}</FieldLabel>
              <NativeSelect id="occasion" value={occasion} onChange={(event) => isOccasion(event.target.value) && setOccasion(event.target.value)}>
                {OCCASION_GROUPS.map((group) => (
                  <NativeSelectOptGroup key={group.kind} label={group.label}>
                    {occasionEntries
                      .filter(([, spec]) => spec.kind === group.kind)
                      .map(([key, spec]) => (
                        <NativeSelectOption key={key} value={key}>
                          {occasionName(key)}
                        </NativeSelectOption>
                      ))}
                  </NativeSelectOptGroup>
                ))}
              </NativeSelect>
            </Field>
            <Field data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor="slug">{m.pageAddress}</FieldLabel>
              <Input id="slug" value={slug} required maxLength={40} placeholder="budi-ani" onChange={(event) => setSlug(event.target.value)} aria-invalid={error ? true : undefined} />
              {error && <FieldError>{error}</FieldError>}
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {m.create}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function PagesScreen() {
  const [pages, setPages] = useState<PageSummary[] | null>(null)
  const load = useCallback(async () => {
    const result = await api("/pages", pagesSchema)
    if (result.ok) setPages(result.data.pages)
    else toast.error(messageText(result.code))
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  return (
    <div className="flex flex-col gap-6">
      <VerifyEmailAlert />
      <Card>
        <CardHeader>
          <CardTitle>{m.myPages}</CardTitle>
          <CardDescription>{m.myPagesIntro}</CardDescription>
          <CardAction>
            <NewPageDialog />
          </CardAction>
        </CardHeader>
        <CardContent>
          {pages === null ? (
            <p className="text-sm text-muted-foreground">{m.loading}</p>
          ) : pages.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>{m.noPages}</EmptyTitle>
                <EmptyDescription>{m.noPagesIntro}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{m.title}</TableHead>
                  <TableHead>{m.occasion}</TableHead>
                  <TableHead>{m.status}</TableHead>
                  <TableHead className="text-end">{m.actions}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pages.map((page) => (
                  <TableRow key={page.id}>
                    <TableCell className="max-w-64 whitespace-normal">
                      <span className="block font-medium [overflow-wrap:anywhere]">{page.title || page.slug}</span>
                      <span className="block text-xs text-muted-foreground"><bdi dir="ltr">/u/{page.slug}</bdi></span>
                    </TableCell>
                    <TableCell>{occasionName(page.occasion)}</TableCell>
                    <TableCell>
                      <PageStatusBadge status={page.status} />
                    </TableCell>
                    <TableCell className="text-end">
                      <Button size="sm" variant="outline" render={<Link to={`/pages/${page.id}`} />}>
                        {m.manage}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
