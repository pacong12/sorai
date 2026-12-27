import { CopyIcon, EllipsisIcon, ExternalLinkIcon, EyeIcon, EyeOffIcon } from "lucide-react"
import { useState } from "react"
import { Link, Navigate, Outlet, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { z } from "zod"
import { usePageTitle } from "@/app/dashboard-layout"
import { useConfirm } from "@/components/confirm"
import { FormDialog } from "@/components/form-dialog"
import { formValues, TextField } from "@/components/form-fields"
import { CardsSkeleton, LoadError, PageSkeleton } from "@/components/loading"
import { PageStatusBadge } from "@/components/page-status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api } from "@/lib/api"
import { m, messageText } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { useScreenPath } from "@/lib/use-screen-path"
import { BillNotice } from "./bill-tab"
import { isInSteps, STEP_OF_BLOCKER } from "./missing-parts"
import { pageDataSchema, type Page, type PageContext } from "./page-kit"
import { PAGE_TABS, tabOf } from "./page-tabs"

/** Each tab is a link, so the address, back button and "open in new tab" keep working. */
function PageTabs({ context, isCard }: { context: PageContext; isCard: boolean }) {
  const { base } = context
  const { pathname, loading } = useScreenPath()
  const last = pathname.replace(/\/+$/, "").slice(base.length + 1)
  const { tab: current, screens, screen } = tabOf(last, isCard)
  const address = (path: string) => (path ? `${base}/${path}` : base)
  return (
    <Tabs value={current} className="gap-6">
      <div className="-mx-4 overflow-x-auto border-b px-4 lg:-mx-6 lg:px-6">
        <TabsList variant="line" aria-label={context.data.page.title || context.data.page.slug} className="group-data-horizontal/tabs:h-11">
          {PAGE_TABS.map(([tab, [[, path]]]) => (
            <TabsTrigger key={tab} value={tab} nativeButton={false} render={<Link to={address(path)} />} className="px-3 after:bg-primary group-data-horizontal/tabs:after:bottom-[-3px]">
              {tab === "guests" && isCard ? m.recipients : m.tabs[tab]}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value={current} className="flex flex-col gap-6 text-base">
        {screens.length > 1 && (
          <Tabs value={screen} className="max-w-full overflow-x-auto">
            <TabsList aria-label={m.tabs[current]} className="group-data-horizontal/tabs:h-9">
              {screens.map(([name, path]) => (
                <TabsTrigger key={name} value={name} nativeButton={false} render={<Link to={address(path)} />} className="px-3">
                  {m.tabs[name]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}
        {loading ? <CardsSkeleton /> : <Outlet context={context} />}
      </TabsContent>
    </Tabs>
  )
}

/** Copies the content into a new draft under another address. */
function DuplicateDialog({ page, base, onClose }: { page: Page; base: string; onClose: () => void }) {
  const navigate = useNavigate()
  const save = async (form: HTMLFormElement) => {
    const result = await api(`${base}/duplicate`, z.object({ id: z.number() }), { method: "POST", body: { slug: formValues(form).slug ?? "" } })
    if (!result.ok) {
      toast.error(messageText(result.code))
      return false
    }
    toast.success(messageText("ok_duplicated"))
    navigate(`/pages/${result.data.id}`)
    return true
  }
  return (
    <FormDialog title={m.duplicateTitle} description={m.duplicateIntro} submitLabel={m.duplicate} onSave={save} onClose={onClose}>
      <TextField label={m.newAddress} name="slug" required maxLength={40} placeholder={`${page.slug}-2`.slice(-40)} />
    </FormDialog>
  )
}

function PageHeader({ data, reload, base }: PageContext) {
  const { page, blockers, bill, isOwner } = data
  const { busy, send } = useChange(reload)
  const confirm = useConfirm()
  const [duplicating, setDuplicating] = useState(false)
  // The Costs tab shows the bill itself.
  const onCosts = useScreenPath().pathname.endsWith("/bill")
  const unpublish = () => confirm({ title: m.unpublishTitle, description: m.unpublishIntro, action: m.unpublish, onConfirm: () => send(`${base}/unpublish`, { done: "ok_unpublished" }) })
  return (
    <div className="flex flex-col gap-4">
      {duplicating && <DuplicateDialog page={page} base={base} onClose={() => setDuplicating(false)} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-heading text-xl font-semibold [overflow-wrap:anywhere]">{page.title || page.slug}</p>
            <PageStatusBadge status={page.status} />
          </div>
          <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]"><bdi dir="ltr">/u/{page.slug}</bdi></p>
        </div>
        <div className="flex flex-wrap gap-2">
          {page.status === "published" && (
            <Button render={<a href={page.publicUrl} target="_blank" rel="noopener" />}>
              {m.viewPage}
              <ExternalLinkIcon />
            </Button>
          )}
          {isOwner && page.status === "draft" && bill.totalAmount > 0 && <Button render={<Link to={`${base}/checkout`} />}>{m.payAndPublish}</Button>}
          {isOwner && page.status === "draft" && bill.totalAmount === 0 && (
            <Button disabled={busy || blockers.length > 0} onClick={() => void send(`${base}/publish`, { done: "ok_published" })}>
              {m.publish}
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button size="icon" variant="outline" aria-label={`${m.actions}: ${page.title || page.slug}`} />}>
              <EllipsisIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto min-w-44">
              <DropdownMenuItem render={<a href={`/dashboard/p/${page.id}/preview`} target="_blank" rel="noopener" />}>
                <EyeIcon />
                {m.preview}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDuplicating(true)}>
                <CopyIcon />
                {m.duplicateTitle}
              </DropdownMenuItem>
              {isOwner && page.status === "published" && (
                <DropdownMenuItem disabled={busy} onClick={unpublish}>
                  <EyeOffIcon />
                  {m.unpublish}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {page.status === "suspended" && (
        <Alert variant="destructive">
          <AlertTitle className="[overflow-wrap:anywhere]">{m.suspendedBecause(page.suspendedReason ?? "-")}</AlertTitle>
        </Alert>
      )}
      {bill.totalAmount > 0 && !onCosts && <BillNotice base={base} totalAmount={bill.totalAmount} currency={bill.currency} text={page.status === "draft" ? undefined : m.billAdded} />}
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

export function PageMissing() {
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
