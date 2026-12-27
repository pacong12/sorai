import { useState, type ReactNode } from "react"
import { ChevronDownIcon } from "lucide-react"
import { formatEventTime } from "@domain/datetime"
import { asksAge, asksParents } from "@domain/occasion-content"
import { MAX_NUMBER_VALUE, MAX_NUMBERS } from "@domain/page-numbers"
import { occasionSpec } from "@domain/occasions"
import { DEFAULT_TIMEZONE } from "@domain/timezones"
import { deletion, useConfirm } from "@/components/confirm"
import { DateField } from "@/components/date-field"
import { FormDialog } from "@/components/form-dialog"
import { CheckboxField, formValues, SelectField, TextAreaField, TextField } from "@/components/form-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { locale, m, messageText } from "@/lib/i18n"
import { TIMEZONE_GROUPS } from "@/lib/timezone-options"
import { useChange } from "@/lib/use-api"
import { PersonPhoto } from "./content-media"
import { MapField } from "./map-field"
import { Row, Rows, Section, usePage, type PageData } from "./page-kit"

type Values = Record<string, string>
type RowView = { id: number; title: string; detail?: ReactNode; badges?: ReactNode; /** Below the row's text and buttons. */ extra?: ReactNode; fields: ReactNode }

type ListSectionProps = {
  path: "people" | "events" | "gifts" | "stories" | "numbers"
  title: string
  /** Said while the list is empty. */
  empty?: string
  /** Left out when the list is full. */
  addLabel: string | undefined
  rows: RowView[]
  newFields: ReactNode
  toBody?: (values: Values) => unknown
}

/** Shared shape of the four lists: rows with edit and delete, and an add dialog. */
function ListSection({ path, title, empty, addLabel, rows, newFields, toBody = (values) => values }: ListSectionProps) {
  const { reload, base } = usePage()
  const { send } = useChange(reload)
  const confirm = useConfirm()
  const url = `${base}/${path}`
  return (
    <Section
      title={title}
      description={rows.length === 0 && empty}
      action={
        addLabel && (
          <FormDialog title={addLabel} trigger={<Button size="sm" variant="outline">{addLabel}</Button>} submitLabel={m.add} onSave={(form) => send(url, { body: toBody(formValues(form)) })}>
            {newFields}
          </FormDialog>
        )
      }
    >
      {rows.length > 0 && (
        <Rows>
          {rows.map((row) => (
            <div key={row.id} className="flex flex-col">
              <Row
                title={row.title}
                detail={row.detail}
                badges={row.badges}
                actions={
                  <>
                    <FormDialog
                      title={row.title}
                      trigger={<Button size="sm" variant="outline">{m.edit}</Button>}
                      submitLabel={m.save}
                      onSave={(form) => send(`${url}/${row.id}`, { method: "PUT", body: toBody(formValues(form)) })}
                    >
                      {row.fields}
                    </FormDialog>
                    <Button size="sm" variant="ghost" onClick={() => confirm(deletion(row.title, () => send(`${url}/${row.id}`, { method: "DELETE", done: "ok_deleted" })))}>
                      {m.delete}
                    </Button>
                  </>
                }
              />
              {row.extra && <div className="pb-3 empty:hidden">{row.extra}</div>}
            </div>
          ))}
        </Rows>
      )}
    </Section>
  )
}

type Content = PageData["content"]

/** Fields most owners leave empty, folded away unless one is filled in. They stay in the form either way. */
function MoreFields({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <Collapsible defaultOpen={open} className="flex flex-col gap-5">
      <CollapsibleTrigger render={<Button variant="ghost" className="group/more self-start" />}>
        {m.moreFields}
        <ChevronDownIcon className="transition-transform group-data-panel-open/more:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent keepMounted className="flex flex-col gap-5 data-closed:hidden">
        {children}
      </CollapsibleContent>
    </Collapsible>
  )
}

function PersonFields({ occasion, value }: { occasion: string; value?: Content["people"][number] }) {
  const roles = occasionSpec(occasion)?.personRoles ?? []
  const [role, setRole] = useState<string>(value?.role ?? roles[0] ?? "")
  // Shown when it says something for this person, or was filled in before.
  const showParents = roles.some((name) => name === role && asksParents(name)) || !!value?.parentsText
  const showAge = asksAge(occasion) || (value?.age ?? null) !== null
  return (
    <>
      <SelectField label={m.personRole} name="role" value={role} onValueChange={setRole} options={roles.map((role) => [role, m.personRoles[role]] as const)} />
      <TextField label={m.fullName} name="fullName" defaultValue={value?.fullName} required maxLength={120} />
      {showParents && <TextField label={m.parents} name="parentsText" defaultValue={value?.parentsText ?? ""} maxLength={200} placeholder={m.parentsExample} />}
      {showAge && <TextField label={m.age} name="age" type="number" inputMode="numeric" defaultValue={value?.age ?? ""} min={0} max={150} />}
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
      empty={messageText("needs_person")}
      addLabel={m.addPerson}
      newFields={<PersonFields occasion={occasion} />}
      toBody={({ age, ...values }) => ({ ...values, age: age ? Number(age) : null })}
      rows={data.content.people.map((person) => ({
        id: person.id,
        title: person.fullName,
        detail: [m.personRoles[person.role], person.parentsText].filter(Boolean).join(" · "),
        extra: <PersonPhoto person={person} />,
        fields: <PersonFields occasion={occasion} value={person} />,
      }))}
    />
  )
}

function EventFields({ value, timezone, names }: { value?: Content["events"][number]; timezone: string; names: readonly string[] }) {
  const [title, setTitle] = useState(value?.title ?? "")
  return (
    <>
      <TextField label={m.eventName} name="title" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={80} placeholder={names[0] ?? m.eventExample} />
      {!title && names.length > 0 && (
        <div className="-mt-2 flex flex-wrap gap-2">
          {names.map((name) => (
            <Button key={name} size="sm" variant="secondary" onClick={() => setTitle(name)}>
              {name}
            </Button>
          ))}
        </div>
      )}
      <DateField withTime label={m.startsAt} name="startsAt" defaultValue={value?.startsAt} required />
      <DateField withTime label={m.endsAt} name="endsAt" defaultValue={value?.endsAt ?? ""} />
      <SelectField label={m.timezone} name="timezone" defaultValue={timezone} groups={TIMEZONE_GROUPS} />
      <TextField label={m.venue} name="venueName" defaultValue={value?.venueName} required maxLength={120} />
      <TextAreaField label={m.address} name="address" defaultValue={value?.address} required maxLength={300} rows={2} />
      <TextField label={m.mapsLink} name="mapsUrl" type="url" defaultValue={value?.mapsUrl ?? ""} maxLength={500} placeholder="https://maps.app.goo.gl/…" />
      <MapField latitude={value?.latitude ?? null} longitude={value?.longitude ?? null} />
      <MoreFields open={!!(value?.dressCode || value?.note || value?.isPrivate)}>
      <TextField label={m.dressCode} name="dressCode" defaultValue={value?.dressCode ?? ""} maxLength={80} />
      <TextAreaField label={m.eventNote} name="note" defaultValue={value?.note ?? ""} maxLength={300} rows={2} placeholder={m.eventNoteExample} />
      <CheckboxField label={m.privateEvent} name="isPrivate" defaultChecked={value?.isPrivate} />
      </MoreFields>
    </>
  )
}

export function EventsSection() {
  const { content, starter } = usePage().data
  const { events } = content
  return (
    <ListSection
      path="events"
      title={m.eventsTitle}
      empty={messageText("needs_event")}
      addLabel={m.addEvent}
      // Events of one invitation usually share a zone.
      newFields={<EventFields timezone={events.at(-1)?.timezone ?? DEFAULT_TIMEZONE} names={starter.events} />}
      toBody={({ isPrivate, latitude, longitude, ...values }) => ({ ...values, isPrivate: isPrivate === "on", latitude: latitude ? Number(latitude) : null, longitude: longitude ? Number(longitude) : null })}
      rows={events.map((event) => ({
        id: event.id,
        title: event.title,
        detail: `${formatEventTime(event.startsAt, event.timezone, event.endsAt, { locale, untilFinished: m.untilFinished })} · ${event.venueName}`,
        badges: event.isPrivate && <Badge variant="outline">{m.privateEventBadge}</Badge>,
        fields: <EventFields value={event} timezone={event.timezone} names={starter.events} />,
      }))}
    />
  )
}

function StoryFields({ value }: { value?: Content["stories"][number] }) {
  return (
    <>
      <TextField label={m.title} name="title" defaultValue={value?.title} required maxLength={80} placeholder={m.storyExample} />
      <DateField label={m.date} name="happenedOn" defaultValue={value?.happenedOn ?? ""} />
      <TextAreaField label={m.story} name="body" defaultValue={value?.body} required maxLength={1000} rows={4} />
    </>
  )
}

export const storyDate = (day: string) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))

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

const giftKindOptions = () => [["bank", m.giftKinds.bank] as const, ["ewallet", m.giftKinds.ewallet] as const, ["address", m.giftKinds.address] as const, ["link", m.giftKinds.link] as const]

function GiftFields({ value }: { value?: Content["gifts"][number] }) {
  const [kind, setKind] = useState<string>(value?.kind ?? "bank")
  return (
    <>
      <SelectField label={m.giftKind} name="kind" value={kind} onValueChange={setKind} options={giftKindOptions()} />
      {kind === "link" ? (
        <>
          <TextField key="link-name" label={m.giftLinkName} name="provider" defaultValue={value?.provider} required maxLength={40} placeholder="Amazon" />
          <TextField key="link-url" label={m.giftLinkUrl} name="accountNumber" type="url" defaultValue={value?.kind === "link" ? value.accountNumber : ""} required maxLength={500} placeholder="https://…" />
        </>
      ) : (
        <>
          <TextField label={m.giftProvider} name="provider" defaultValue={value?.provider} required maxLength={40} placeholder="BCA" />
          <TextField label={m.giftNumber} name="accountNumber" defaultValue={value?.kind === "link" ? "" : value?.accountNumber} required maxLength={200} />
          <TextField label={m.giftHolder} name="holderName" defaultValue={value?.holderName} required maxLength={80} />
        </>
      )}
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
        title: gift.kind === "link" ? gift.provider : `${gift.provider} · ${gift.accountNumber}`,
        detail: gift.kind === "link" ? <bdi dir="ltr">{gift.accountNumber}</bdi> : m.accountHolder(gift.holderName),
        fields: <GiftFields value={gift} />,
      }))}
    />
  )
}

function NumberFields({ value }: { value?: Content["numbers"][number] }) {
  return (
    <>
      <TextField label={m.numberValue} name="value" defaultValue={value?.value} required maxLength={MAX_NUMBER_VALUE} placeholder="365" autoComplete="off" />
      <TextField label={m.numberLabel} name="label" defaultValue={value?.label} required maxLength={80} placeholder={m.numberExample} autoComplete="off" />
    </>
  )
}

/** T-118: what the year in review counts. */
export function NumbersSection() {
  const { numbers } = usePage().data.content
  return (
    <ListSection
      path="numbers"
      title={m.numbersTitle}
      empty={m.numbersEmpty}
      addLabel={numbers.length < MAX_NUMBERS ? m.addNumber : undefined}
      newFields={<NumberFields />}
      rows={numbers.map((number) => ({ id: number.id, title: number.value, detail: number.label, fields: <NumberFields value={number} /> }))}
    />
  )
}
