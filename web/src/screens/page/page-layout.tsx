import { ExternalLinkIcon } from "lucide-react"
import { Link, Navigate, Outlet, useParams } from "react-router"
import { usePageTitle } from "@/app/dashboard-layout"
import { useConfirm } from "@/components/confirm"
import { CardsSkeleton, LoadError, PageSkeleton } from "@/components/loading"
import { PageStatusBadge } from "@/components/page-status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { m, messageText } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { useScreenPath } from "@/lib/use-screen-path"
import { BillNotice } from "./bill-tab"
import { isInSteps, STEP_OF_BLOCKER } from "./missing-parts"
import { pageDataSchema, type PageContext } from "./page-kit"

const TABS = [
  ["content", ""],
  ["look", "look"],
  ["recipients", "recipients"],
  ["responses", "responses"],
  ["checkin", "checkin"],
  ["bill", "bill"],
] as const

/** Each tab is a link, so the address, back button and "open in new tab" keep working. */
function PageTabs({ context, isCard }: { context: PageContext; isCard: boolean }) {
  const { base } = context
  const { pathname, loading } = useScreenPath()
  const last = pathname.replace(/\/+$/, "").slice(base.length + 1)
  const current = TABS.find(([, path]) => path === last)?.[0] ?? "content"
  return (
    <Tabs value={current} className="gap-6">
      <div className="-mx-4 overflow-x-auto border-b px-4 lg:-mx-6 lg:px-6">
        <TabsList variant="line" aria-label={context.data.page.title || context.data.page.slug} className="group-data-horizontal/tabs:h-11">
          {TABS.filter(([tab]) => tab !== "checkin" || !isCard).map(([tab, path]) => (
            <TabsTrigger key={tab} value={tab} nativeButton={false} render={<Link to={path ? `${base}/${path}` : base} />} className="px-3 after:bg-primary group-data-horizontal/tabs:after:bottom-[-3px]">
              {m.tabs[tab]}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value={current} className="flex flex-col gap-6 text-base">
        {loading ? <CardsSkeleton /> : <Outlet context={context} />}
      </TabsContent>
    </Tabs>
  )
}

function PageHeader({ data, reload, base }: PageContext) {
  const { page, blockers, bill } = data
  const { busy, send } = useChange(reload)
  const confirm = useConfirm()
  const unpublish = () => confirm({ title: m.unpublishTitle, description: m.unpublishIntro, action: m.unpublish, onConfirm: () => send(`${base}/unpublish`, { done: "ok_unpublished" }) })
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-heading text-xl font-semibold [overflow-wrap:anywhere]">{page.title || page.slug}</p>
            <PageStatusBadge status={page.status} />
          </div>
          <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]"><bdi dir="ltr">/u/{page.slug}</bdi></p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" render={<a href={`/dashboard/p/${page.id}/preview`} target="_blank" rel="noopener" />}>
            {m.preview}
          </Button>
          {page.status === "published" && (
            <>
              <Button variant="outline" disabled={busy} onClick={unpublish}>
                {m.unpublish}
              </Button>
              <Button render={<a href={page.publicUrl} target="_blank" rel="noopener" />}>
                {m.viewPage}
                <ExternalLinkIcon />
              </Button>
            </>
          )}
          {page.status === "draft" && bill.totalAmount > 0 && <Button render={<Link to={`${base}/bill`} />}>{m.payAndPublish}</Button>}
          {page.status === "draft" && bill.totalAmount === 0 && (
            <Button disabled={busy || blockers.length > 0} onClick={() => void send(`${base}/publish`, { done: "ok_published" })}>
              {m.publish}
            </Button>
          )}
        </div>
      </div>
      {page.status === "suspended" && (
        <Alert variant="destructive">
          <AlertTitle className="[overflow-wrap:anywhere]">{m.suspendedBecause(page.suspendedReason ?? "-")}</AlertTitle>
        </Alert>
      )}
      {bill.totalAmount > 0 && <BillNotice base={base} totalAmount={bill.totalAmount} currency={bill.currency} text={page.status === "draft" ? undefined : m.billAdded} />}
      {page.status === "draft" && blockers.length > 0 && (
        <Alert>
          <AlertTitle>{m.beforePublishing}</AlertTitle>
          <AlertDescription>
            <ul className="list-disc ps-4">
              {blockers.map((blocker) => (
                <li key={blocker}>{messageText(blocker)}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}

function PageMissing() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{m.pageMissing}</EmptyTitle>
        <EmptyDescription>{m.pageMissingIntro}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button render={<Link to="/" />}>{m.backToPages}</Button>
      </EmptyContent>
    </Empty>
  )
}

function LoadedPage({ base }: { base: string }) {
  const { data, error, reload } = useApi(base, pageDataSchema)
  usePageTitle(data ? data.page.title || data.page.slug : null)
  if (error === "not_found") return <PageMissing />
  if (!data) return error ? <LoadError error={error} onRetry={reload} /> : <PageSkeleton />
  // Back to where the owner left off: the first thing still missing, or else the last step.
  if (isInSteps(data.page)) return <Navigate to={`${base}/setup/${STEP_OF_BLOCKER[data.blockers[0] ?? ""] ?? "publish"}`} replace />
  const context: PageContext = { data, reload, base }
  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader {...context} />
      <PageTabs context={context} isCard={data.page.kind === "card"} />
    </div>
  )
}

/** Header and tabs around one page. The key drops the old page's state when a duplicate opens. */
export function PageLayout() {
  const { id = "" } = useParams()
  if (!/^\d+$/.test(id)) return <PageMissing />
  return <LoadedPage key={id} base={`/pages/${id}`} />
}
