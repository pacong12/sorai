import type { FormEvent } from "react"
import { Link } from "react-router"
import { z } from "zod"
import { CopyLinkButton } from "@/components/copy-button"
import { formValues, TextField } from "@/components/form-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { m } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { Hint, Row, Rows, Section, Stats, TabState, usePage } from "./page-kit"

const checkinSchema = z.object({
  hasCheckin: z.boolean(),
  hasPin: z.boolean(),
  deskUrl: z.string(),
  summary: z.object({ guests: z.number(), arrived: z.number(), arrivedPax: z.number() }),
  arrived: z.array(z.object({ id: z.number(), name: z.string(), groupLabel: z.string().nullable(), checkedInPax: z.number().nullable() })),
})

type DeskProps = { hasPin: boolean; deskUrl: string; reload: () => Promise<void> }

function DeskSection({ hasPin, deskUrl, reload }: DeskProps) {
  const { data, base } = usePage()
  const { busy, send } = useChange(reload)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    if (await send(`${base}/checkin/pin`, { method: "PUT", body: formValues(form) })) form.reset()
  }
  return (
    <Section title={m.deskTitle} description={hasPin ? undefined : m.deskNeedsPin}>
      {data.page.status !== "published" && <Hint>{m.deskAfterPublish}</Hint>}
      {hasPin && (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" render={<a href={deskUrl} target="_blank" rel="noopener" />}>
            {m.openDesk}
          </Button>
          <CopyLinkButton value={deskUrl} />
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void send(`${base}/checkin/pin`, { method: "DELETE" })}>
            {m.closeDesk}
          </Button>
        </div>
      )}
      <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
        <TextField label={hasPin ? m.newPin : m.pin} name="pin" type="password" inputMode="numeric" pattern="[0-9]{6}" title={m.codes.checkin_pin_format} required maxLength={6} autoComplete="new-password" />
        {hasPin && <Hint>{m.newPinHint}</Hint>}
        <Button type="submit" disabled={busy} className="self-start">
          {m.savePin}
        </Button>
      </form>
    </Section>
  )
}

export function CheckinTab() {
  const { base } = usePage()
  const { data, error, reload } = useApi(`${base}/checkin`, checkinSchema)
  if (!data) return <TabState error={error} onRetry={reload} />
  if (!data.hasCheckin) {
    return (
      <Section title={m.tabs.checkin} description={m.checkinNotInPlan}>
        <Button className="self-start" render={<Link to={`${base}/plan`} />}>
          {m.seePlans}
        </Button>
      </Section>
    )
  }
  return (
    <>
      <Stats
        items={[
          [m.guestsArrived, data.summary.arrived],
          [m.peopleArrived, data.summary.arrivedPax],
          [m.recipients, data.summary.guests],
        ]}
      />
      <DeskSection hasPin={data.hasPin} deskUrl={data.deskUrl} reload={reload} />
      <Section title={m.arrivedTitle}>
        {data.arrived.length === 0 ? (
          <Hint>{m.noneArrived}</Hint>
        ) : (
          <Rows>
            {data.arrived.map((guest) => (
              <Row key={guest.id} title={guest.name} detail={guest.groupLabel} badges={<Badge>{m.people(guest.checkedInPax ?? 0)}</Badge>} />
            ))}
          </Rows>
        )}
      </Section>
    </>
  )
}
