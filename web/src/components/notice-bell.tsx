import { BellIcon, HeartIcon, ReceiptIcon, UserCheckIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Link } from "react-router"
import { z } from "zod"
import { currencySchema } from "@/components/bill-lines"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover"
import { api } from "@/lib/api"
import { formatPrice, locale, m } from "@/lib/i18n"

const common = { id: z.string(), at: z.string(), pageId: z.number(), pageTitle: z.string(), isUnread: z.boolean() }
const noticesSchema = z.object({
  unread: z.number(),
  notices: z.array(
    z.discriminatedUnion("kind", [
      z.object({ ...common, kind: z.literal("payment"), totalAmount: z.number(), currency: currencySchema }),
      z.object({ ...common, kind: z.literal("rsvp"), name: z.string(), attendance: z.enum(["yes", "no", "maybe"]), pax: z.number() }),
      z.object({ ...common, kind: z.literal("wish"), name: z.string(), excerpt: z.string() }),
    ]),
  ),
})
type Notices = z.infer<typeof noticesSchema>
type Notice = Notices["notices"][number]

const REFRESH_MS = 60_000
const ICONS = { payment: ReceiptIcon, rsvp: UserCheckIcon, wish: HeartIcon }
const when = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" })

function textOf(notice: Notice): { title: string; detail: string; to: string } {
  const base = `/pages/${notice.pageId}`
  switch (notice.kind) {
    case "payment":
      return { title: m.paymentReceived, detail: formatPrice(notice.totalAmount, notice.currency), to: `${base}/bill` }
    case "rsvp":
      return { title: notice.name, detail: notice.attendance === "yes" ? `${m.attendance.yes}, ${m.people(notice.pax)}` : m.attendance[notice.attendance], to: `${base}/responses` }
    case "wish":
      return { title: notice.name, detail: notice.excerpt, to: `${base}/responses` }
  }
}

function NoticeRow({ notice, onOpen }: { notice: Notice; onOpen: () => void }) {
  const { title, detail, to } = textOf(notice)
  const Icon = ICONS[notice.kind]
  return (
    <Item size="sm" className={notice.isUnread ? "flex-nowrap bg-muted" : "flex-nowrap"} render={<Link to={to} onClick={onOpen} />}>
      <ItemMedia variant="icon">
        <Icon />
      </ItemMedia>
      <ItemContent className="min-w-0 gap-0.5">
        <ItemTitle className="line-clamp-1 w-auto [overflow-wrap:anywhere]">{title}</ItemTitle>
        <ItemDescription className="line-clamp-2 text-start [overflow-wrap:anywhere]">{detail}</ItemDescription>
        <ItemDescription className="line-clamp-1 text-start text-xs [overflow-wrap:anywhere]">{`${notice.pageTitle}, ${when.format(new Date(notice.at))}`}</ItemDescription>
      </ItemContent>
    </Item>
  )
}

/** Payments, RSVPs and wishes from all pages. Opening the list marks what it shows as read. */
export function NoticeBell() {
  const [data, setData] = useState<Notices>({ unread: 0, notices: [] })
  const [open, setOpen] = useState(false)
  useEffect(() => {
    // A failed check says nothing: the next one is a minute away. An open list stays as it is.
    if (open) return
    let isCurrent = true
    const load = async () => {
      if (document.hidden) return
      const result = await api("/notices", noticesSchema)
      if (result.ok && isCurrent) setData(result.data)
    }
    void load()
    const timer = setInterval(() => void load(), REFRESH_MS)
    return () => {
      isCurrent = false
      clearInterval(timer)
    }
  }, [open])
  const change = async (next: boolean) => {
    const newest = data.notices[0]
    if (next && data.unread > 0 && newest) {
      setData({ ...data, unread: 0 })
      await api("/notices/seen", z.unknown(), { method: "PUT", body: { until: newest.at } })
    }
    setOpen(next)
  }
  return (
    <Popover open={open} onOpenChange={(next) => void change(next)}>
      <PopoverTrigger render={<Button size="icon" variant="ghost" className="relative" aria-label={data.unread > 0 ? `${m.notices}: ${m.unread(data.unread)}` : m.notices} />}>
        <BellIcon />
        {data.unread > 0 && <Badge className="absolute -end-0.5 -top-0.5 h-4 min-w-4 px-1 text-[0.625rem] tabular-nums">{data.unread}</Badge>}
      </PopoverTrigger>
      <PopoverContent align="end" className="max-h-[70svh] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto">
        <PopoverTitle className="px-1 font-medium">{m.notices}</PopoverTitle>
        {data.notices.length === 0 ? (
          <p className="px-1 pb-1 text-muted-foreground">{m.noNotices}</p>
        ) : (
          <ItemGroup className="gap-1">
            {data.notices.map((notice) => (
              <NoticeRow key={notice.id} notice={notice} onOpen={() => setOpen(false)} />
            ))}
          </ItemGroup>
        )}
      </PopoverContent>
    </Popover>
  )
}
