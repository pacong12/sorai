import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { CopyLinkButton } from "@/components/copy-button"
import { formValues, SelectField, TextAreaField, TextField } from "@/components/form-fields"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { COUNTRY_OPTIONS } from "@/lib/country-options"
import { formatDay, m, messageText } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { ConfirmDelete, Hint, Row, Rows, Section, Stats, TabState, usePage } from "./page-kit"

const recipientSchema = z.object({
  id: z.number(),
  name: z.string(),
  phone: z.string().nullable(),
  sentAt: z.string().nullable(),
  openedAt: z.string().nullable(),
  attendance: z.enum(["yes", "no", "maybe"]).nullable(),
  link: z.string(),
  whatsappUrl: z.string(),
})
const listSchema = z.object({
  recipients: z.array(recipientSchema),
  maxRecipients: z.number().nullable(),
  country: z.string(),
  guestData: z.object({ purgedAt: z.string().nullable(), purgeOn: z.string().nullable() }),
})
const importSchema = z.object({ added: z.number(), rejected: z.array(z.object({ line: z.number(), text: z.string() })) })
type RecipientList = z.infer<typeof listSchema>
type Recipient = z.infer<typeof recipientSchema>
type RejectedLine = z.infer<typeof importSchema>["rejected"][number]

// Shorter lists are quicker to read than to search.
const SEARCH_FROM = 8

function DeliveryBadge({ recipient }: { recipient: Recipient }) {
  if (recipient.openedAt) return <Badge>{m.opened}</Badge>
  if (recipient.sentAt) return <Badge variant="secondary">{m.sent}</Badge>
  return <Badge variant="outline">{m.notSent}</Badge>
}

function RecipientRow({ recipient, showRsvp, reload }: { recipient: Recipient; showRsvp: boolean; reload: () => Promise<void> }) {
  const { base } = usePage()
  const { send } = useChange(reload)
  const url = `${base}/recipients/${recipient.id}`
  // The link itself opens WhatsApp, so a popup blocker or a slow request cannot stop it.
  const markSent = async () => {
    const result = await api(`${url}/sent`, z.unknown(), { method: "POST" })
    if (result.ok) await reload()
    else toast.error(messageText(result.code))
  }
  return (
    <Row
      title={recipient.name}
      detail={recipient.phone ? <bdi dir="ltr">+{recipient.phone}</bdi> : m.noPhone}
      badges={
        <>
          <DeliveryBadge recipient={recipient} />
          {showRsvp && recipient.attendance && <Badge variant="secondary">{m.attendance[recipient.attendance]}</Badge>}
        </>
      }
      actions={
        <>
          <Button size="sm" onClick={() => void markSent()} render={<a href={recipient.whatsappUrl} target="_blank" rel="noopener noreferrer" />}>
            {m.sendWhatsapp}
          </Button>
          <CopyLinkButton value={recipient.link} />
          <ConfirmDelete name={recipient.name} trigger={<Button size="sm" variant="ghost">{m.delete}</Button>} onConfirm={() => send(url, { method: "DELETE", done: "ok_deleted" })} />
        </>
      }
    />
  )
}

const matches = (recipient: Recipient, query: string) => recipient.name.toLowerCase().includes(query) || (recipient.phone ?? "").includes(query.replace(/\D/g, "") || query)

function ListSection({ list, reload }: { list: RecipientList; reload: () => Promise<void> }) {
  const { data, base } = usePage()
  const [search, setSearch] = useState("")
  const { recipients, maxRecipients } = list
  if (recipients.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{m.noRecipients}</EmptyTitle>
          <EmptyDescription>{m.noRecipientsIntro}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  const query = search.trim().toLowerCase()
  const shown = query ? recipients.filter((recipient) => matches(recipient, query)) : recipients
  const opened = recipients.filter((recipient) => recipient.openedAt).length
  const sent = recipients.filter((recipient) => recipient.sentAt || recipient.openedAt).length
  return (
    <Section
      title={m.recipientList}
      description={maxRecipients === null ? undefined : m.recipientsOf(recipients.length, maxRecipients)}
      action={
        <Button size="sm" variant="outline" render={<a href={`/api/v1${base}/recipients.csv`} download />}>
          {m.downloadCsv}
        </Button>
      }
    >
      <Stats
        items={[
          [m.recipients, recipients.length],
          [m.sent, sent],
          [m.opened, opened],
        ]}
      />
      {recipients.length >= SEARCH_FROM && (
        <Input type="search" aria-label={m.searchRecipients} placeholder={m.searchRecipients} value={search} onChange={(event) => setSearch(event.target.value)} />
      )}
      {shown.length === 0 ? (
        <Hint>{m.noMatch}</Hint>
      ) : (
        <Rows>
          {shown.map((recipient) => (
            <RecipientRow key={recipient.id} recipient={recipient} showRsvp={data.page.kind === "invitation"} reload={reload} />
          ))}
        </Rows>
      )}
    </Section>
  )
}

function AddSection({ country, reload }: { country: string; reload: () => Promise<void> }) {
  const { base } = usePage()
  const { busy, send } = useChange(reload)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    if (!(await send(`${base}/recipients`, { body: formValues(form) }))) return
    // The country stays: the next guest usually has the same one.
    for (const name of ["name", "phone"]) {
      const input = form.elements.namedItem(name)
      if (input instanceof HTMLInputElement) input.value = ""
    }
    form.querySelector("input")?.focus()
  }
  return (
    <Section title={m.addRecipient}>
      <form onSubmit={(event) => void submit(event)}>
        <FieldGroup>
          <TextField label={m.name} name="name" required maxLength={80} />
          <SelectField label={m.phoneCountry} name="country" options={COUNTRY_OPTIONS} defaultValue={country} />
          <TextField label={m.whatsappNumber} name="phone" type="tel" maxLength={30} />
          <Button type="submit" disabled={busy} className="self-start">
            {m.add}
          </Button>
        </FieldGroup>
      </form>
    </Section>
  )
}

function ImportSection({ country, reload }: { country: string; reload: () => Promise<void> }) {
  const { base } = usePage()
  const [busy, setBusy] = useState(false)
  const [rejected, setRejected] = useState<RejectedLine[]>([])
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    setBusy(true)
    const result = await api(`${base}/recipients/import`, importSchema, { method: "POST", body: formValues(form) })
    if (result.ok) {
      setRejected(result.data.rejected)
      toast.success(m.addedCount(result.data.added))
      const lines = form.elements.namedItem("lines")
      // Only what still needs fixing stays in the box.
      if (lines instanceof HTMLTextAreaElement) lines.value = result.data.rejected.map((line) => line.text).join("\n")
      await reload()
    } else toast.error(messageText(result.code))
    setBusy(false)
  }
  return (
    <Section title={m.pasteTitle}>
      {rejected.length > 0 && (
        <Alert>
          <AlertTitle>{m.skippedLines}</AlertTitle>
          <AlertDescription>
            <ul className="list-disc ps-4">
              {rejected.map((line) => (
                <li key={line.line} className="[overflow-wrap:anywhere]">
                  {m.line(line.line, line.text)}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      <form onSubmit={(event) => void submit(event)}>
        <FieldGroup>
          <SelectField label={m.phoneCountry} name="country" options={COUNTRY_OPTIONS} defaultValue={country} />
          <TextAreaField label={m.pasteLabel} name="lines" rows={8} required maxLength={60000} placeholder={m.pasteExample} />
          <Button type="submit" disabled={busy} className="self-start">
            {m.addAll}
          </Button>
        </FieldGroup>
      </form>
    </Section>
  )
}

function guestDataNote({ purgedAt, purgeOn }: RecipientList["guestData"]): string {
  if (purgedAt) return m.guestDataPurged(formatDay(purgedAt))
  return purgeOn ? m.guestDataPurgeOn(formatDay(purgeOn)) : m.guestDataPolicy
}

/** BR-05: tells the owner when guest data goes, and lets them delete it now. */
function GuestDataSection({ guestData, reload }: { guestData: RecipientList["guestData"]; reload: () => Promise<void> }) {
  const { base } = usePage()
  const { busy, send } = useChange(reload)
  const [open, setOpen] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const remove = async () => {
    if (await send(`${base}/guest-data/delete`, { body: { confirm: true }, done: "ok_guest_data_deleted" })) setOpen(false)
  }
  return (
    <Section title={m.guestDataTitle} description={guestDataNote(guestData)}>
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          setConfirmed(false)
        }}
      >
        <AlertDialogTrigger render={<Button variant="destructive" className="self-start" />}>{m.guestDataDelete}</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{m.guestDataDeleteTitle}</AlertDialogTitle>
          </AlertDialogHeader>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-primary" />
            {m.guestDataConfirm}
          </label>
          <AlertDialogFooter>
            <AlertDialogCancel>{m.cancel}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={!confirmed || busy} onClick={() => void remove()}>
              {m.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Section>
  )
}

export function RecipientsTab() {
  const { base } = usePage()
  const { data, error, reload } = useApi(`${base}/recipients`, listSchema)
  if (!data) return <TabState error={error} onRetry={reload} />
  return (
    <>
      <ListSection list={data} reload={reload} />
      <AddSection country={data.country} reload={reload} />
      <ImportSection country={data.country} reload={reload} />
      <GuestDataSection guestData={data.guestData} reload={reload} />
    </>
  )
}
