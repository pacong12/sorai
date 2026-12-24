import { z } from "zod"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { m } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { Hint, Row, Rows, Section, Stats, TabState, usePage } from "./page-kit"

const responsesSchema = z.object({
  summary: z.object({ yes: z.number(), no: z.number(), maybe: z.number(), unanswered: z.number(), attendingPax: z.number() }),
  recipientCount: z.number(),
  rsvps: z.array(z.object({ id: z.number(), name: z.string(), attendance: z.enum(["yes", "no", "maybe"]), pax: z.number() })),
  wishes: z.array(z.object({ id: z.number(), name: z.string(), message: z.string(), isHidden: z.boolean() })),
})
type Responses = z.infer<typeof responsesSchema>

function RsvpSections({ summary, rsvps }: Pick<Responses, "summary" | "rsvps">) {
  return (
    <>
      <Section title={m.attendanceTitle}>
        <Stats
          items={[
            [m.attendance.yes, summary.yes],
            [m.totalAttending, summary.attendingPax],
            [m.attendance.no, summary.no],
            [m.attendance.maybe, summary.maybe],
            [m.unanswered, summary.unanswered],
          ]}
        />
      </Section>
      <Section title={m.rsvpTitle}>
        {rsvps.length === 0 ? (
          <Hint>{m.noRsvps}</Hint>
        ) : (
          <Rows>
            {rsvps.map((rsvp) => (
              <Row
                key={rsvp.id}
                title={rsvp.name}
                detail={rsvp.attendance === "yes" ? m.people(rsvp.pax) : null}
                badges={<Badge variant={rsvp.attendance === "yes" ? "default" : "secondary"}>{m.attendance[rsvp.attendance]}</Badge>}
              />
            ))}
          </Rows>
        )}
      </Section>
    </>
  )
}

export function ResponsesTab() {
  const { data: pageData, base } = usePage()
  const { data, error, reload } = useApi(`${base}/responses`, responsesSchema)
  const { busy, send } = useChange(reload)
  if (!data) return <TabState error={error} onRetry={reload} />
  const { wishes } = data
  return (
    <>
      {pageData.page.kind === "invitation" ? (
        <RsvpSections summary={data.summary} rsvps={data.rsvps} />
      ) : (
        <Stats
          items={[
            [m.recipients, data.recipientCount],
            [m.wishes, wishes.length],
          ]}
        />
      )}
      <Section title={m.wishes}>
        {wishes.length === 0 ? (
          <Hint>{m.noWishes}</Hint>
        ) : (
          <Rows>
            {wishes.map((wish) => (
              <Row
                key={wish.id}
                title={wish.name}
                detail={wish.message}
                badges={wish.isHidden && <Badge variant="outline">{m.hidden}</Badge>}
                actions={
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => void send(`${base}/wishes/${wish.id}`, { method: "PUT", body: { isHidden: !wish.isHidden } })}>
                    {wish.isHidden ? m.show : m.hide}
                  </Button>
                }
              />
            ))}
          </Rows>
        )}
      </Section>
    </>
  )
}
