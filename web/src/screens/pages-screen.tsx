import { useEffect, useState } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { useSessionUser } from "@/app/session"
import { ListCard, type Column } from "@/components/data-list"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { TableCell, TableRow } from "@/components/ui/table"
import { api } from "@/lib/api"
import { m, messageText, occasionName, site } from "@/lib/i18n"
import { useApi } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { PageStatusBadge } from "@/components/page-status-badge"
import type { Option } from "@/components/form-fields"
import { Link, useLocation, useNavigate } from "react-router"
import { hasSeenTour, startTour } from "@/lib/tour"
import { isInSteps } from "@/screens/page/missing-parts"

const pageSchema = z.object({
  id: z.number(),
  slug: z.string(),
  kind: z.enum(["invitation", "card"]),
  occasion: z.string(),
  status: z.enum(["draft", "published", "archived", "suspended"]),
  title: z.string(),
  publishedAt: z.string().nullable(),
  updatedAt: z.string(),
})
const pagesSchema = z.object({ pages: z.array(pageSchema) })

const KINDS: readonly Option[] = [
  ["invitation", site.kindInvitation],
  ["card", site.kindCard],
]
const kindName = Object.fromEntries(KINDS)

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

type PageRow = z.infer<typeof pageSchema>
const COLUMNS: Column[] = [
  { label: m.title, by: "title" },
  { label: m.occasion, by: "occasion", className: "hidden sm:table-cell" },
  { label: m.status, by: "status" },
  { label: m.actions, className: "text-end" },
]
const SORTS = {
  title: (page: PageRow) => page.title || page.slug,
  occasion: (page: PageRow) => occasionName(page.occasion),
  status: (page: PageRow) => m.pageStatus[page.status],
}

export function PagesScreen() {
  const { data, error, reload } = useApi("/pages", pagesSchema)
  const list = useList(data?.pages ?? [], {
    match: (page, query) => `${page.title} ${page.slug} ${occasionName(page.occasion)}`.toLowerCase().includes(query),
    filter: (page, kind) => page.kind === kind,
    sorts: SORTS,
  })
  // Asked for on the help screen, or the first visit of someone who has nothing yet.
  const isAsked = useLocation().state === "tour"
  const wantsTour = data !== null && (isAsked || (data.pages.length === 0 && !hasSeenTour()))
  const navigate = useNavigate()
  useEffect(() => {
    if (!wantsTour) return
    if (isAsked) void navigate(".", { replace: true, state: null })
    startTour()
  }, [wantsTour, isAsked, navigate])
  return (
    <div className="flex flex-col gap-6">
      <VerifyEmailAlert />
      <ListCard
        title={m.myPages}
        description={m.myPagesIntro}
        action={<Button data-tour="new" render={<Link to="/pages/new" />}>{m.newPage}</Button>}
        list={list}
        searchLabel={m.searchPages}
        filter={{ label: m.occasion, options: KINDS }}
        columns={COLUMNS}
        data={data}
        error={error}
        onRetry={reload}
        empty={
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{m.noPages}</EmptyTitle>
              <EmptyDescription>{m.noPagesIntro}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        }
        row={(page) => (
          <TableRow key={page.id}>
            <TableCell className="max-w-64 whitespace-normal [overflow-wrap:anywhere]">
              <span className="block font-medium">{page.title || page.slug}</span>
              <span className="block text-muted-foreground"><bdi dir="ltr">/u/{page.slug}</bdi></span>
              <span className="block text-muted-foreground sm:hidden">{`${occasionName(page.occasion)}, ${kindName[page.kind]}`}</span>
            </TableCell>
            <TableCell className="hidden sm:table-cell">
              <span className="block">{occasionName(page.occasion)}</span>
              <span className="block text-muted-foreground">{kindName[page.kind]}</span>
            </TableCell>
            <TableCell>
              <PageStatusBadge status={page.status} />
            </TableCell>
            <TableCell className="text-end">
              <Button size="sm" variant="outline" render={<Link to={`/pages/${page.id}`} />}>
                {isInSteps(page) ? m.resume : m.manage}
              </Button>
            </TableCell>
          </TableRow>
        )}
      />
    </div>
  )
}
