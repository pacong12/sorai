import type { FormEvent } from "react"
import { z } from "zod"
import { useConfirm } from "@/components/confirm"
import { CopyLinkButton } from "@/components/copy-button"
import { formValues, TextField } from "@/components/form-fields"
import { ListCard, type Column } from "@/components/data-list"
import { Button } from "@/components/ui/button"
import { TableCell, TableRow } from "@/components/ui/table"
import { extraPrice, m } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { BillNotice } from "./bill-tab"
import { Hint, Section, Stats, TabState, usePage } from "./page-kit"

const checkinSchema = z.object({
  hasCheckin: z.boolean(),
  isPaid: z.boolean(),
  hasPin: z.boolean(),
  deskUrl: z.string(),
  summary: z.object({ guests: z.number(), arrived: z.number(), arrivedPax: z.number() }),
  arrived: z.array(z.object({ id: z.number(), name: z.string(), groupLabel: z.string().nullable(), checkedInPax: z.number().nullable() })),
})

type DeskProps = { hasPin: boolean; deskUrl: string; reload: () => Promise<void> }

function DeskSection({ hasPin, deskUrl, reload }: DeskProps) {
  const { data, base } = usePage()
  const { busy, send } = useChange(reload)
  const confirm = useConfirm()
  const close = () => confirm({ title: m.closeDeskTitle, description: m.closeDeskIntro, action: m.closeDesk, onConfirm: () => send(`${base}/checkin/pin`, { method: "DELETE" }) })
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
          <Button size="sm" variant="outline" disabled={busy} onClick={close}>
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

type Arrived = z.infer<typeof checkinSchema>["arrived"]

const COLUMNS: Column[] = [
  { label: m.name, by: "name" },
  { label: m.peopleArrived, by: "pax", className: "text-end" },
]

function ArrivedList({ arrived, reload }: { arrived: Arrived; reload: () => Promise<void> }) {
  const list = useList(arrived, {
    match: (guest, query) => `${guest.name} ${guest.groupLabel ?? ""}`.toLowerCase().includes(query),
    sorts: { name: (guest) => guest.name, pax: (guest) => guest.checkedInPax ?? 0 },
  })
  return (
    <ListCard
      title={m.arrivedTitle}
      list={list}
      searchLabel={m.searchName}
      columns={COLUMNS}
      data={arrived}
      error={null}
      onRetry={reload}
      empty={<Hint>{m.noneArrived}</Hint>}
      row={(guest) => (
        <TableRow key={guest.id}>
          <TableCell className="whitespace-normal [overflow-wrap:anywhere]">
            <span className="block font-medium">{guest.name}</span>
            {guest.groupLabel && <span className="block text-muted-foreground">{guest.groupLabel}</span>}
          </TableCell>
          <TableCell className="text-end tabular-nums">{guest.checkedInPax ?? 0}</TableCell>
        </TableRow>
      )}
    />
  )
}

export function CheckinTab() {
  const { data: { page, prices, bill }, base, reload: reloadPage } = usePage()
  const { data, error, reload } = useApi(`${base}/checkin`, checkinSchema)
  const { busy, send } = useChange(async () => void (await Promise.all([reload(), reloadPage()])))
  if (!data) return <TabState error={error} onRetry={reload} />
  if (!data.hasCheckin) {
    return (
      <Section title={m.tabs.checkin} description={m.checkinIntro(extraPrice(prices.checkin, prices.currency))}>
        <Button className="self-start" disabled={busy} onClick={() => void send(`${base}/extras`, { method: "PUT", body: { extras: [...page.extras, "checkin"] } })}>
          {m.turnOnCheckin}
        </Button>
      </Section>
    )
  }
  return (
    <>
      {!data.isPaid && <BillNotice base={base} totalAmount={prices.checkin || bill.totalAmount} currency={prices.currency} text={m.checkinUnpaid} />}
      <Stats
        items={[
          [m.guestsArrived, data.summary.arrived],
          [m.peopleArrived, data.summary.arrivedPax],
          [m.recipients, data.summary.guests],
        ]}
      />
      <DeskSection hasPin={data.hasPin} deskUrl={data.deskUrl} reload={reload} />
      <ArrivedList arrived={data.arrived} reload={reload} />
    </>
  )
}
