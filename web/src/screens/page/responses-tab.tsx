import { STICKER_NAMES, stickerPicture, STICKERS } from "@domain/stickers"
import { z } from "zod"
import { ListCard, ListFooter, ListToolbar, type Column } from "@/components/data-list"
import { AudioPlayer } from "@/components/audio-player"
import type { Option } from "@/components/form-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TableCell, TableRow } from "@/components/ui/table"
import { m } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { Hint, Row, Rows, Section, Stats, TabState, usePage } from "./page-kit"

const wishSchema = z.object({ id: z.number(), name: z.string(), message: z.string(), sticker: z.enum(STICKER_NAMES).nullable(), isHidden: z.boolean(), voiceKey: z.string().nullable() })

export const responsesSchema = z.object({
  summary: z.object({ yes: z.number(), no: z.number(), maybe: z.number(), unanswered: z.number(), attendingPax: z.number() }),
  recipientCount: z.number(),
  rsvps: z.array(z.object({ id: z.number(), name: z.string(), attendance: z.enum(["yes", "no", "maybe"]), pax: z.number(), foodNote: z.string().nullable() })),
  wishes: z.array(wishSchema),
  /** What others wrote on a card that is signed together. */
  notes: z.array(wishSchema),
})
type Responses = z.infer<typeof responsesSchema>

type Rsvp = Responses["rsvps"][number]
type Reload = { reload: () => Promise<void> }

const RSVP_COLUMNS: Column[] = [
  { label: m.name, by: "name" },
  { label: m.rsvp, by: "attendance" },
  { label: m.foodNote, className: "hidden sm:table-cell" },
]
const RSVP_SORTS = {
  name: (rsvp: Rsvp) => rsvp.name,
  // Attending first, the largest parties on top.
  attendance: (rsvp: Rsvp) => (rsvp.attendance === "yes" ? -rsvp.pax : rsvp.attendance === "maybe" ? 1 : 2),
}

function RsvpSections({ summary, rsvps, reload }: Pick<Responses, "summary" | "rsvps"> & Reload) {
  const list = useList(rsvps, {
    match: (rsvp, query) => `${rsvp.name} ${rsvp.foodNote ?? ""}`.toLowerCase().includes(query),
    filter: (rsvp, attendance) => rsvp.attendance === attendance,
    sorts: RSVP_SORTS,
  })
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
      <ListCard
        title={m.rsvpTitle}
        list={list}
        searchLabel={m.searchName}
        filter={{ label: m.rsvp, options: Object.entries(m.attendance) }}
        columns={RSVP_COLUMNS}
        data={rsvps}
        error={null}
        onRetry={reload}
        empty={<Hint>{m.noRsvps}</Hint>}
        row={(rsvp) => (
          <TableRow key={rsvp.id}>
            <TableCell className="whitespace-normal [overflow-wrap:anywhere]">
              <span className="block font-medium">{rsvp.name}</span>
              {rsvp.foodNote && <span className="block text-muted-foreground sm:hidden">{`${m.foodNote}: ${rsvp.foodNote}`}</span>}
            </TableCell>
            <TableCell>
              <Badge variant={rsvp.attendance === "yes" ? "default" : "secondary"}>{m.attendance[rsvp.attendance]}</Badge>
              {rsvp.attendance === "yes" && <span className="ms-2 whitespace-nowrap">{m.people(rsvp.pax)}</span>}
            </TableCell>
            <TableCell className="hidden max-w-64 whitespace-normal [overflow-wrap:anywhere] sm:table-cell">{rsvp.foodNote ?? "-"}</TableCell>
          </TableRow>
        )}
      />
    </>
  )
}

const WISH_STATES: Option[] = [
  ["shown", m.shown],
  ["hidden", m.hidden],
]

function WishDetail({ wish: { sticker, message, voiceKey, name } }: { wish: Responses["wishes"][number] }) {
  return (
    <>
      {sticker && <img src={stickerPicture(sticker)} alt={STICKERS[sticker]} className="me-2 inline-block size-7" />}
      {message}
      {voiceKey && <div className="mt-2"><AudioPlayer src={`/voice/${voiceKey}`} label={`${m.voiceTitle}: ${name}`} /></div>}
    </>
  )
}

function WishesSection({ wishes, reload, title = m.wishes, empty = m.noWishes }: Pick<Responses, "wishes"> & Reload & { title?: string; empty?: string }) {
  const { base } = usePage()
  const { busy, send } = useChange(reload)
  const list = useList(wishes, {
    match: (wish, query) => `${wish.name} ${wish.message}`.toLowerCase().includes(query),
    filter: (wish, state) => wish.isHidden === (state === "hidden"),
  })
  return (
    <Section title={title}>
      {wishes.length === 0 ? (
        <Hint>{empty}</Hint>
      ) : (
        <>
          <ListToolbar list={list} searchLabel={m.searchWishes} filter={{ label: m.status, options: WISH_STATES }} />
          {list.total === 0 && <Hint>{m.noMatch}</Hint>}
          <Rows>
            {list.shown.map((wish) => (
              <Row
                key={wish.id}
                title={wish.name}
                detail={<WishDetail wish={wish} />}
                badges={wish.isHidden && <Badge variant="outline">{m.hidden}</Badge>}
                actions={
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => void send(`${base}/wishes/${wish.id}`, { method: "PUT", body: { isHidden: !wish.isHidden } })}>
                    {wish.isHidden ? m.show : m.hide}
                  </Button>
                }
              />
            ))}
          </Rows>
          <ListFooter list={list} />
        </>
      )}
    </Section>
  )
}

export function ResponsesTab() {
  const { data: pageData, base } = usePage()
  const { data, error, reload } = useApi(`${base}/responses`, responsesSchema)
  if (!data) return <TabState error={error} onRetry={reload} />
  const { wishes } = data
  return (
    <>
      {pageData.page.kind === "invitation" ? (
        <RsvpSections summary={data.summary} rsvps={data.rsvps} reload={reload} />
      ) : (
        <Stats
          items={[
            [m.recipients, data.recipientCount],
            [m.wishes, wishes.length],
          ]}
        />
      )}
      {(data.notes.length > 0 || pageData.page.signUrl) && <WishesSection wishes={data.notes} reload={reload} title={m.notesTitle} empty={m.noNotes} />}
      <WishesSection wishes={wishes} reload={reload} />
    </>
  )
}
