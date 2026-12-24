import { useState, type FormEvent, type ReactElement, type ReactNode } from "react"
import { formatEventTime } from "@domain/datetime"
import { occasionSpec } from "@domain/occasions"
import { DEFAULT_TIMEZONE } from "@domain/timezones"
import { formValues, SelectField, TextAreaField, TextField } from "@/components/form-fields"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import { locale, m } from "@/lib/i18n"
import { TIMEZONE_GROUPS } from "@/lib/timezone-options"
import { useChange } from "@/lib/use-api"
import { ConfirmDelete, Row, Rows, Section, usePage, type PageData } from "./page-kit"

type Values = Record<string, string>
type RowView = { id: number; title: string; detail?: string | null; fields: ReactNode }

type RowDialogProps = { title: string; trigger: ReactElement; triggerLabel: string; submitLabel: string; fields: ReactNode; onSave: (values: Values) => Promise<boolean> }

function RowDialog({ title, trigger, triggerLabel, submitLabel, fields, onSave }: RowDialogProps) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    const saved = await onSave(formValues(event.currentTarget))
    setBusy(false)
    if (saved) setOpen(false)
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger}>{triggerLabel}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <form onSubmit={(event) => void submit(event)} className="flex min-w-0 flex-col gap-6">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <FieldGroup>{fields}</FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={busy}>
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

type ListSectionProps = {
  path: "people" | "events" | "gifts" | "stories"
  title: string
  addLabel: string
  rows: RowView[]
  newFields: ReactNode
  toBody?: (values: Values) => unknown
}

/** Shared shape of the four lists: rows with edit and delete, and an add dialog. */
function ListSection({ path, title, addLabel, rows, newFields, toBody = (values) => values }: ListSectionProps) {
  const { reload, base } = usePage()
  const { send } = useChange(reload)
  const url = `${base}/${path}`
  return (
    <Section
      title={title}
      action={
        <RowDialog
          title={addLabel}
          trigger={<Button size="sm" variant="outline" />}
          triggerLabel={addLabel}
          submitLabel={m.add}
          fields={newFields}
          onSave={(values) => send(url, { body: toBody(values) })}
        />
      }
    >
      {rows.length > 0 && (
        <Rows>
          {rows.map((row) => (
            <Row
              key={row.id}
              title={row.title}
              detail={row.detail}
              actions={
                <>
                  <RowDialog
                    title={row.title}
                    trigger={<Button size="sm" variant="outline" />}
                    triggerLabel={m.edit}
                    submitLabel={m.save}
                    fields={row.fields}
                    onSave={(values) => send(`${url}/${row.id}`, { method: "PUT", body: toBody(values) })}
                  />
                  <ConfirmDelete name={row.title} trigger={<Button size="sm" variant="ghost">{m.delete}</Button>} onConfirm={() => send(`${url}/${row.id}`, { method: "DELETE", done: "ok_deleted" })} />
                </>
              }
            />
          ))}
        </Rows>
      )}
    </Section>
  )
}

type Content = PageData["content"]

function PersonFields({ occasion, value }: { occasion: string; value?: Content["people"][number] }) {
  const roles = occasionSpec(occasion)?.personRoles ?? []
  return (
    <>
      <SelectField label={m.personRole} name="role" defaultValue={value?.role} options={roles.map((role) => [role, m.personRoles[role]] as const)} />
      <TextField label={m.fullName} name="fullName" defaultValue={value?.fullName} required maxLength={120} />
      <TextField label={m.nickname} name="nickname" defaultValue={value?.nickname ?? ""} maxLength={40} />
      <TextField label={m.parents} name="parentsText" defaultValue={value?.parentsText ?? ""} maxLength={200} placeholder={m.parentsExample} />
      <TextField label={m.age} name="age" type="number" inputMode="numeric" defaultValue={value?.age ?? ""} min={0} max={150} />
    </>
  )
}

export function PeopleSection() {
  const { data } = usePage()
  const { occasion } = data.page
  return (
    <ListSection
      path="people"
      title={m.peopleTitle}
      addLabel={m.addPerson}
      newFields={<PersonFields occasion={occasion} />}
      toBody={({ age, ...values }) => ({ ...values, age: age ? Number(age) : null })}
      rows={data.content.people.map((person) => ({
        id: person.id,
        title: person.fullName,
        detail: [m.personRoles[person.role], person.parentsText].filter(Boolean).join(" · "),
        fields: <PersonFields occasion={occasion} value={person} />,
      }))}
    />
  )
}

function EventFields({ value, timezone }: { value?: Content["events"][number]; timezone: string }) {
  return (
    <>
      <TextField label={m.eventName} name="title" defaultValue={value?.title} required maxLength={80} placeholder={m.eventExample} />
      <TextField label={m.startsAt} name="startsAt" type="datetime-local" defaultValue={value?.startsAt} required />
      <TextField label={m.endsAt} name="endsAt" type="datetime-local" defaultValue={value?.endsAt ?? ""} />
      <SelectField label={m.timezone} name="timezone" defaultValue={timezone} groups={TIMEZONE_GROUPS} />
      <TextField label={m.venue} name="venueName" defaultValue={value?.venueName} required maxLength={120} />
      <TextAreaField label={m.address} name="address" defaultValue={value?.address} required maxLength={300} rows={2} />
      <TextField label={m.mapsLink} name="mapsUrl" type="url" defaultValue={value?.mapsUrl ?? ""} maxLength={500} placeholder="https://maps.app.goo.gl/…" />
      <TextField label={m.dressCode} name="dressCode" defaultValue={value?.dressCode ?? ""} maxLength={80} />
    </>
  )
}

export function EventsSection() {
  const { events } = usePage().data.content
  return (
    <ListSection
      path="events"
      title={m.eventsTitle}
      addLabel={m.addEvent}
      // Events of one invitation usually share a zone.
      newFields={<EventFields timezone={events.at(-1)?.timezone ?? DEFAULT_TIMEZONE} />}
      rows={events.map((event) => ({
        id: event.id,
        title: event.title,
        detail: `${formatEventTime(event.startsAt, event.timezone, event.endsAt, { locale, untilFinished: m.untilFinished })} · ${event.venueName}`,
        fields: <EventFields value={event} timezone={event.timezone} />,
      }))}
    />
  )
}

function StoryFields({ value }: { value?: Content["stories"][number] }) {
  return (
    <>
      <TextField label={m.title} name="title" defaultValue={value?.title} required maxLength={80} placeholder={m.storyExample} />
      <TextField label={m.date} name="happenedOn" type="date" defaultValue={value?.happenedOn ?? ""} />
      <TextAreaField label={m.story} name="body" defaultValue={value?.body} required maxLength={1000} rows={4} />
    </>
  )
}

const storyDate = (day: string) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))

export function StoriesSection() {
  const { stories } = usePage().data.content
  return (
    <ListSection
      path="stories"
      title={m.storiesTitle}
      addLabel={m.addStory}
      newFields={<StoryFields />}
      rows={stories.map((story) => ({
        id: story.id,
        title: story.title,
        detail: story.happenedOn ? storyDate(story.happenedOn) : null,
        fields: <StoryFields value={story} />,
      }))}
    />
  )
}

const giftKindOptions = () => [["bank", m.giftKinds.bank] as const, ["ewallet", m.giftKinds.ewallet] as const, ["address", m.giftKinds.address] as const]

function GiftFields({ value }: { value?: Content["gifts"][number] }) {
  return (
    <>
      <SelectField label={m.giftKind} name="kind" defaultValue={value?.kind} options={giftKindOptions()} />
      <TextField label={m.giftProvider} name="provider" defaultValue={value?.provider} required maxLength={40} placeholder="BCA" />
      <TextField label={m.giftNumber} name="accountNumber" defaultValue={value?.accountNumber} required maxLength={200} />
      <TextField label={m.giftHolder} name="holderName" defaultValue={value?.holderName} required maxLength={80} />
    </>
  )
}

export function GiftsSection() {
  const { gifts } = usePage().data.content
  return (
    <ListSection
      path="gifts"
      title={m.giftsTitle}
      addLabel={m.addGift}
      newFields={<GiftFields />}
      rows={gifts.map((gift) => ({
        id: gift.id,
        title: `${gift.provider} · ${gift.accountNumber}`,
        detail: m.accountHolder(gift.holderName),
        fields: <GiftFields value={gift} />,
      }))}
    />
  )
}
