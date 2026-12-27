import { CopyIcon, DownloadIcon, PencilIcon, SendIcon, Trash2Icon } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { deletion, useConfirm } from "@/components/confirm"
import { ListCard, RowMenu, type Column } from "@/components/data-list"
import { FormDialog } from "@/components/form-dialog"
import { CheckboxField, formValues, SelectField, TextAreaField, TextField, type Option } from "@/components/form-fields"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { TableCell, TableRow } from "@/components/ui/table"
import { api } from "@/lib/api"
import { copyLink } from "@/lib/copy-link"
import { COUNTRY_OPTIONS } from "@/lib/country-options"
import { formatDay, locale, m, messageText } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { GuestFile } from "./guest-file"
import { ImageSection } from "./image-section"
import { Section, Stats, TabState, usePage } from "./page-kit"

const recipientSchema = z.object({
  id: z.number(),
  name: z.string(),
  phone: z.string().nullable(),
  sentAt: z.string().nullable(),
  openedAt: z.string().nullable(),
  attendance: z.enum(["yes", "no", "maybe"]).nullable(),
  eventIds: z.array(z.number()),
  link: z.string(),
  whatsappUrl: z.string(),
})
export const recipientListSchema = z.object({
  recipients: z.array(recipientSchema),
  maxRecipients: z.number().nullable(),
  country: z.string(),
  guestData: z.object({ purgedAt: z.string().nullable(), purgeOn: z.string().nullable() }),
})
const importSchema = z.object({ added: z.number(), completed: z.number(), skipped: z.number(), rejected: z.array(z.object({ line: z.number(), text: z.string() })) })
type RecipientList = z.infer<typeof recipientListSchema>
type Recipient = z.infer<typeof recipientSchema>
type RejectedLine = z.infer<typeof importSchema>["rejected"][number]

const usePrivateEvents = () => usePage().data.content.events.filter((event) => event.isPrivate)

/** T-025: which private events the guest sees; hidden while the page has none. */
function PrivateEventsField({ chosen = [] }: { chosen?: number[] }) {
  const events = usePrivateEvents()
  if (events.length === 0) return null
  return (
    <FieldSet className="gap-0">
      <FieldLegend variant="label">{m.privateEventsTitle}</FieldLegend>
      {events.map((event) => (
        <CheckboxField key={event.id} label={event.title} name="eventIds" value={String(event.id)} defaultChecked={chosen.includes(event.id)} />
      ))}
    </FieldSet>
  )
}

const formBody = (form: HTMLFormElement) => ({ ...formValues(form), eventIds: new FormData(form).getAll("eventIds").map(Number) })

type CountryReload = { country: string; reload: () => Promise<void> }

function RecipientFields({ country, recipient }: { country: string; recipient?: Recipient }) {
  return (
    <>
      <TextField label={m.name} name="name" required maxLength={80} defaultValue={recipient?.name} />
      <SelectField label={m.phoneCountry} name="country" options={COUNTRY_OPTIONS} defaultValue={country} />
      <TextField label={m.whatsappNumber} name="phone" type="tel" maxLength={30} dir="ltr" defaultValue={recipient?.phone ? `+${recipient.phone}` : ""} />
      <PrivateEventsField {...(recipient && { chosen: recipient.eventIds })} />
    </>
  )
}

function AddDialog({ country, reload }: CountryReload) {
  const { base } = usePage()
  const { send } = useChange(reload)
  return (
    <FormDialog title={m.addRecipient} trigger={<Button size="sm">{m.addRecipient}</Button>} submitLabel={m.add} onSave={(form) => send(`${base}/recipients`, { body: formBody(form) })}>
      <RecipientFields country={country} />
    </FormDialog>
  )
}

function EditDialog({ recipient, country, reload, onClose }: CountryReload & { recipient: Recipient; onClose: () => void }) {
  const { base } = usePage()
  const { send } = useChange(reload)
  return (
    <FormDialog title={m.editRecipient} submitLabel={m.save} onSave={(form) => send(`${base}/recipients/${recipient.id}`, { method: "PUT", body: formBody(form) })} onClose={onClose}>
      <RecipientFields country={country} recipient={recipient} />
    </FormDialog>
  )
}

function RejectedLines({ lines }: { lines: RejectedLine[] }) {
  if (lines.length === 0) return null
  return (
    <Alert>
      <AlertTitle>{m.skippedLines}</AlertTitle>
      <AlertDescription>
        <ul className="list-disc ps-4">
          {lines.map((line) => (
            <li key={line.line} className="[overflow-wrap:anywhere]">
              {m.line(line.line, line.text)}
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  )
}

/** Closes when every line was added; otherwise stays open with only the lines that still need fixing. */
function ImportDialog({ country, reload }: CountryReload) {
  const { base } = usePage()
  const [rejected, setRejected] = useState<RejectedLine[]>([])
  const box = useRef<HTMLTextAreaElement>(null)
  const showLines = (lines: string[]) => {
    if (box.current) box.current.value = lines.join("\n")
  }
  const paste = async (form: HTMLFormElement) => {
    const result = await api(`${base}/recipients/import`, importSchema, { method: "POST", body: formBody(form) })
    if (!result.ok) {
      toast.error(messageText(result.code))
      return false
    }
    const { added, completed, skipped } = result.data
    setRejected(result.data.rejected)
    const [title, ...details] = [added > 0 && m.addedCount(added), completed > 0 && m.numbersCompleted(completed), skipped > 0 && m.alreadyListed(skipped)].filter((line) => line !== false)
    const show = added + completed > 0 ? toast.success : toast.info
    show(title, { description: details.join(" ") })
    showLines(result.data.rejected.map((line) => line.text))
    await reload()
    return result.data.rejected.length === 0
  }
  return (
    <FormDialog title={m.pasteTitle} trigger={<Button size="sm" variant="outline" onClick={() => setRejected([])}>{m.pasteTitle}</Button>} submitLabel={m.addAll} onSave={paste}>
      <RejectedLines lines={rejected} />
      <GuestFile
        onLines={(lines) => {
          setRejected([])
          showLines(lines)
        }}
      />
      <SelectField label={m.phoneCountry} name="country" options={COUNTRY_OPTIONS} defaultValue={country} />
      <TextAreaField ref={box} label={m.pasteLabel} name="lines" rows={8} required maxLength={60000} placeholder={m.pasteExample} />
      <PrivateEventsField />
    </FormDialog>
  )
}

type Delivery = "notSent" | "sent" | "opened"
const DELIVERY: Record<Delivery, { order: number; variant: "outline" | "secondary" | "default" }> = {
  notSent: { order: 0, variant: "outline" },
  sent: { order: 1, variant: "secondary" },
  opened: { order: 2, variant: "default" },
}
const deliveryOf = ({ openedAt, sentAt }: Recipient): Delivery => (openedAt ? "opened" : sentAt ? "sent" : "notSent")

function DeliveryBadge({ recipient }: { recipient: Recipient }) {
  const delivery = deliveryOf(recipient)
  return <Badge variant={DELIVERY[delivery].variant}>{m[delivery]}</Badge>
}

function AttendanceText({ recipient }: { recipient: Recipient }) {
  return recipient.attendance ? <Badge variant="secondary">{m.attendance[recipient.attendance]}</Badge> : <span className="text-muted-foreground">{m.unanswered}</span>
}

type RecipientRowProps = { recipient: Recipient; showRsvp: boolean; reload: () => Promise<void>; onEdit: () => void }

function RecipientRow({ recipient, showRsvp, reload, onEdit }: RecipientRowProps) {
  const { base } = usePage()
  const { send } = useChange(reload)
  const confirm = useConfirm()
  const url = `${base}/recipients/${recipient.id}`
  const privateEvents = usePrivateEvents().filter((event) => recipient.eventIds.includes(event.id))
  // The link itself opens WhatsApp, so a popup blocker or a slow request cannot stop it.
  const markSent = async () => {
    const result = await api(`${url}/sent`, z.unknown(), { method: "POST" })
    if (result.ok) await reload()
    else toast.error(messageText(result.code))
  }
  return (
    <TableRow>
      <TableCell className="min-w-32 whitespace-normal [overflow-wrap:anywhere]">
        <span className="block font-medium">{recipient.name}</span>
        <span className="block text-muted-foreground">{recipient.phone ? <bdi dir="ltr">+{recipient.phone}</bdi> : m.noPhone}</span>
        <span className="mt-1 flex flex-wrap gap-1 empty:hidden">
          <span className="contents sm:hidden">
            <DeliveryBadge recipient={recipient} />
            {showRsvp && recipient.attendance && <AttendanceText recipient={recipient} />}
          </span>
          {privateEvents.map((event) => (
            <Badge key={event.id} variant="outline" className="h-auto whitespace-normal">
              {event.title}
            </Badge>
          ))}
        </span>
      </TableCell>
      <TableCell className="hidden sm:table-cell">
        <DeliveryBadge recipient={recipient} />
      </TableCell>
      {showRsvp && (
        <TableCell className="hidden sm:table-cell">
          <AttendanceText recipient={recipient} />
        </TableCell>
      )}
      <TableCell>
        <div className="flex items-center justify-end gap-1">
          <Button size="sm" variant={recipient.sentAt ? "outline" : "default"} onClick={() => void markSent()} render={<a href={recipient.whatsappUrl} target="_blank" rel="noopener noreferrer" />}>
            <SendIcon data-icon="inline-start" />
            <span className="max-sm:sr-only">{m.sendWhatsapp}</span>
          </Button>
          <RowMenu name={recipient.name}>
            <DropdownMenuItem onClick={() => void copyLink(recipient.link)}>
              <CopyIcon />
              {m.copyLink}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onEdit}>
              <PencilIcon />
              {m.edit}
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => confirm(deletion(recipient.name, () => send(url, { method: "DELETE", done: "ok_deleted" })))}>
              <Trash2Icon />
              {m.delete}
            </DropdownMenuItem>
          </RowMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}

// Numbers are typed with spaces, dashes or +; "table 1" is a name, not a number. A leading 0 is not stored.
const isPhoneText = (query: string) => /\d/.test(query) && /^[\d\s()+.-]+$/.test(query)
const matches = (recipient: Recipient, query: string) =>
  recipient.name.toLowerCase().includes(query) || (isPhoneText(query) && (recipient.phone ?? "").includes(query.replace(/\D/g, "").replace(/^0+/, "")))
const fitsFilter = (recipient: Recipient, value: string) => deliveryOf(recipient) === value || (recipient.attendance ?? "unanswered") === value

const ACTIONS: Column = { label: m.actions, className: "text-end" }
const BASE_COLUMNS: Column[] = [
  { label: m.name, by: "name" },
  { label: m.status, by: "delivery", className: "hidden sm:table-cell" },
]
const CARD_COLUMNS = [...BASE_COLUMNS, ACTIONS]
const INVITATION_COLUMNS = [...BASE_COLUMNS, { label: m.rsvp, by: "attendance", className: "hidden sm:table-cell" }, ACTIONS]
const SORTS = {
  name: (recipient: Recipient) => recipient.name,
  delivery: (recipient: Recipient) => DELIVERY[deliveryOf(recipient)].order,
  attendance: (recipient: Recipient) => ["yes", "maybe", "no", null].indexOf(recipient.attendance),
}
const DELIVERY_OPTIONS: Option[] = [
  ["notSent", m.notSent],
  ["sent", m.sent],
  ["opened", m.opened],
]
const ATTENDANCE_OPTIONS: Option[] = [["unanswered", m.unanswered], ...Object.entries(m.attendance)]

function ListSection({ data, reload }: { data: RecipientList; reload: () => Promise<void> }) {
  const { data: pageData, base } = usePage()
  const [editing, setEditing] = useState<Recipient | null>(null)
  const { recipients, maxRecipients, country } = data
  const showRsvp = pageData.page.kind === "invitation"
  const list = useList(recipients, { match: matches, filter: fitsFilter, sorts: SORTS })
  const opened = recipients.filter((recipient) => recipient.openedAt).length
  const sent = recipients.filter((recipient) => recipient.sentAt || recipient.openedAt).length
  return (
    <>
      <Stats
        items={[
          [m.recipients, recipients.length],
          [m.sent, sent],
          [m.opened, opened],
        ]}
      />
      <ListCard
        title={m.recipientList}
        description={maxRecipients === null ? undefined : m.recipientsOf(recipients.length, maxRecipients)}
        action={
          <>
            {recipients.length > 0 && (
              <Button size="sm" variant="ghost" render={<a href={`/api/v1${base}/recipients.csv?lang=${locale}`} download />}>
                <DownloadIcon data-icon="inline-start" />
                {m.downloadCsv}
              </Button>
            )}
            <ImportDialog country={country} reload={reload} />
            <AddDialog country={country} reload={reload} />
          </>
        }
        list={list}
        searchLabel={m.searchRecipients}
        filter={{ label: m.status, options: showRsvp ? [...DELIVERY_OPTIONS, ...ATTENDANCE_OPTIONS] : DELIVERY_OPTIONS }}
        columns={showRsvp ? INVITATION_COLUMNS : CARD_COLUMNS}
        data={data}
        error={null}
        onRetry={reload}
        empty={
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{m.noRecipients}</EmptyTitle>
              <EmptyDescription>{m.noRecipientsIntro}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        }
        row={(recipient) => <RecipientRow key={recipient.id} recipient={recipient} showRsvp={showRsvp} reload={reload} onEdit={() => setEditing(recipient)} />}
      />
      {editing && <EditDialog recipient={editing} country={country} reload={reload} onClose={() => setEditing(null)} />}
    </>
  )
}

function guestDataNote({ purgedAt, purgeOn }: RecipientList["guestData"]): string {
  if (purgedAt) return m.guestDataPurged(formatDay(purgedAt))
  return purgeOn ? m.guestDataPurgeOn(formatDay(purgeOn)) : m.guestDataPolicy
}

/** BR-05: tells the owner when guest data goes, and lets them delete it now. */
function GuestDataSection({ guestData, reload }: { guestData: RecipientList["guestData"]; reload: () => Promise<void> }) {
  const { base } = usePage()
  const { send } = useChange(reload)
  const confirm = useConfirm()
  const remove = () =>
    confirm({
      title: m.guestDataDeleteTitle,
      description: m.guestDataAlso,
      acknowledge: m.guestDataConfirm,
      action: m.delete,
      onConfirm: () => send(`${base}/guest-data/delete`, { body: { confirm: true }, done: "ok_guest_data_deleted" }),
    })
  return (
    <Section title={m.guestDataTitle} description={guestData.purgedAt ? guestDataNote(guestData) : `${guestDataNote(guestData)} ${m.guestDataAlso}`}>
      <Button variant="destructive" className="self-start" onClick={remove}>
        {m.guestDataDelete}
      </Button>
    </Section>
  )
}

export function RecipientsTab() {
  const { base, data: pageData } = usePage()
  const { data, error, reload } = useApi(`${base}/recipients`, recipientListSchema)
  if (!data) return <TabState error={error} onRetry={reload} />
  return (
    <>
      <ListSection data={data} reload={reload} />
      {pageData.page.format !== "canvas" && (pageData.page.status === "published" || pageData.page.status === "archived") && <ImageSection />}
      <GuestDataSection guestData={data.guestData} reload={reload} />
    </>
  )
}
