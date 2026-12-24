import { ExternalLinkIcon } from "lucide-react"
import { NavLink, Link, Outlet, useParams } from "react-router"
import { PageStatusBadge } from "@/components/page-status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { m, messageText } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { pageDataSchema, TabState, type PageContext } from "./page-kit"

const TABS = [
  ["content", ""],
  ["recipients", "recipients"],
  ["responses", "responses"],
  ["checkin", "checkin"],
  ["plan", "plan"],
] as const

function PageTabs({ base, isCard }: { base: string; isCard: boolean }) {
  return (
    <nav className="-mx-4 overflow-x-auto border-b px-4 lg:-mx-6 lg:px-6">
      <ul className="flex gap-1">
        {TABS.filter(([tab]) => tab !== "checkin" || !isCard).map(([tab, path]) => (
          <li key={tab}>
            <NavLink
              to={path ? `${base}/${path}` : base}
              end
              className="-mb-px flex min-h-11 items-center border-b-2 border-transparent px-3 text-sm font-medium whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground"
            >
              {m.tabs[tab]}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function PageHeader({ data, reload, base }: PageContext) {
  const { page, blockers } = data
  const { busy, send } = useChange(reload)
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
              <Button variant="outline" disabled={busy} onClick={() => void send(`${base}/unpublish`, { done: "ok_unpublished" })}>
                {m.unpublish}
              </Button>
              <Button render={<a href={page.publicUrl} target="_blank" rel="noopener" />}>
                {m.viewPage}
                <ExternalLinkIcon />
              </Button>
            </>
          )}
          {page.status === "draft" && (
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
  if (error === "not_found") return <PageMissing />
  if (!data) return <TabState error={error} onRetry={reload} />
  const context: PageContext = { data, reload, base }
  return (
    <div className="flex w-full max-w-4xl flex-col gap-6">
      <PageHeader {...context} />
      <PageTabs base={base} isCard={data.page.kind === "card"} />
      <Outlet context={context} />
    </div>
  )
}

/** Header and tabs around one page. The key drops the old page's state when a duplicate opens. */
export function PageLayout() {
  const { id = "" } = useParams()
  if (!/^\d+$/.test(id)) return <PageMissing />
  return <LoadedPage key={id} base={`/pages/${id}`} />
}
