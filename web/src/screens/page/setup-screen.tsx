import { ExternalLinkIcon } from "lucide-react"
import { useState, type RefObject } from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router"
import { usePageTitle } from "@/app/dashboard-layout"
import { CopyLinkButton } from "@/components/copy-button"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { ScreenPreview, ScreenToggle, useScreen } from "@/components/screen-preview"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { api } from "@/lib/api"
import { m, messageText, site } from "@/lib/i18n"
import { cn } from "cn"
import { useApi, useChange } from "@/lib/use-api"
import { StepContext, type Saver } from "@/lib/use-step-save"
import { BillSection, Estimate, ExtrasSection } from "./bill-tab"
import { EventsSection, PeopleSection } from "./content-lists"
import { CoverPhotoSection, GallerySection, MusicSection } from "./content-media"
import { usePageParts, WordsSections } from "./content-tab"
import { ImageSection } from "./image-section"
import { LookSections } from "./look-tab"
import { isInSteps, MissingParts, STEP_OF_BLOCKER } from "./missing-parts"
import { PageContextProvider, pageDataSchema, Section, usePage, type PageContext } from "./page-kit"
import { PageSteps, StepBar, stepTitles } from "./page-steps"
import { PartsSection } from "./parts-section"

function PhotosStep() {
  const { gallery } = usePageParts()
  return (
    <>
      <CoverPhotoSection />
      {gallery && <GallerySection />}
      <MusicSection />
    </>
  )
}

function Shared() {
  const { data, base } = usePage()
  return (
    <Section title={m.shareTitle} description={m.shareIntro}>
      <p className="[overflow-wrap:anywhere]">
        <bdi dir="ltr">{data.page.publicUrl}</bdi>
      </p>
      <div className="flex flex-wrap gap-2">
        <CopyLinkButton value={data.page.publicUrl} />
        <Button size="sm" variant="outline" render={<a href={data.page.publicUrl} target="_blank" rel="noopener" />}>
          {m.viewPage}
          <ExternalLinkIcon />
        </Button>
        <Button size="sm" render={<Link to={`${base}/recipients`} />}>
          {m.addRecipient}
        </Button>
      </div>
    </Section>
  )
}

function PublishStep() {
  const { data, reload, base } = usePage()
  const { page, blockers } = data
  const [screen, setScreen] = useScreen()
  const isWide = screen === "desktop"
  const preview = `/dashboard/p/${page.id}/preview`
  const { busy, send } = useChange(reload)
  return (
    <>
      {page.status === "published" && (
        <>
          <Shared />
          <ImageSection />
        </>
      )}
      <div className={cn("grid items-start gap-6", !isWide && "xl:grid-cols-2")}>
        <Section title={m.readyTitle} description={m.readyIntro}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ScreenToggle screen={screen} onChange={setScreen} />
            <Button variant="outline" render={<a href={preview} target="_blank" rel="noopener" />}>
              {site.openFull}
              <ExternalLinkIcon />
            </Button>
          </div>
          <ScreenPreview title={m.preview} src={preview} screen={screen} className="h-[80svh]" />
          {page.status === "draft" && data.bill.totalAmount === 0 && blockers.length > 0 && <MissingParts />}
          {page.status === "draft" && data.bill.totalAmount === 0 && blockers.length === 0 && (
            <Button disabled={busy} onClick={() => void send(`${base}/publish`, { done: "ok_published" })} className="self-start">
              {busy && <Spinner data-icon="inline-start" />}
              {m.publish}
            </Button>
          )}
        </Section>
        <div className={cn("grid min-w-0 items-start gap-6", isWide && "xl:grid-cols-2")}>
          <ExtrasSection />
          <BillSection />
        </div>
      </div>
    </>
  )
}

function Setup({ context, step }: { context: PageContext; step: string }) {
  const { data, base } = context
  const navigate = useNavigate()
  const [savers] = useState(() => new Set<RefObject<Saver>>())
  const [busy, setBusy] = useState(false)
  const titles = stepTitles(data.page.kind)
  const index = titles.findIndex(([id]) => id === step)
  if (index < 1) return <Navigate to={`${base}/setup/look`} replace />
  const editing = isInSteps(data.page)
  // Only the last step stays open once the page is out, to share it from.
  if (!editing && step !== "publish") return <Navigate to={base} replace />

  /** What this step has to have before the next one, asked after saving. */
  const missingHere = async () => {
    if (!Object.values(STEP_OF_BLOCKER).includes(step)) return undefined
    const fresh = await api(base, pageDataSchema)
    return fresh.ok ? fresh.data.blockers.find((blocker) => STEP_OF_BLOCKER[blocker] === step) : undefined
  }

  /** Moving on, back or sideways all keep what was typed. */
  const open = async (id: string) => {
    setBusy(true)
    let saved = true
    // One after the other: each save refreshes the page's data.
    for (const saver of [...savers]) saved = (await saver.current()) && saved
    const isForward = titles.findIndex(([title]) => title === id) > index
    const blocker = saved && isForward ? await missingHere() : undefined
    setBusy(false)
    if (blocker) toast.error(messageText(blocker))
    if (!saved || blocker) return
    navigate(`${base}/setup/${id}`)
    window.scrollTo({ top: 0 })
  }
  const missing = new Set(data.blockers.map((blocker) => STEP_OF_BLOCKER[blocker]))
  const steps = titles.map(([id, title], position) => ({
    id,
    title,
    state: id === step ? ("current" as const) : missing.has(id) || (id === "publish" && data.page.status === "draft") || (position > index && data.page.status === "draft") ? ("todo" as const) : ("done" as const),
    // The occasion is fixed once the page exists.
    onOpen: position === 0 || busy || !editing ? undefined : () => void open(id),
  }))
  const previous = titles[index - 1]?.[0]
  const next = titles[index + 1]?.[0]
  return (
    <div className="flex w-full flex-1 flex-col gap-6">
      <PageSteps steps={steps} />
      <StepContext value={savers}>
        <PageContextProvider value={context}>
          <div key={step} className="flex flex-col gap-6 text-base">
            {step === "look" && <LookSections />}
            {step === "parts" && <PartsSection />}
            {step === "people" && <PeopleSection />}
            {step === "events" && <EventsSection />}
            {step === "content" && <WordsSections />}
            {step === "photos" && <PhotosStep />}
            {step === "publish" && <PublishStep />}
          </div>
        </PageContextProvider>
      </StepContext>
      <StepBar>
        {editing && index > 1 && previous ? (
          <Button size="lg" variant="outline" disabled={busy} onClick={() => void open(previous)}>
            {m.back}
          </Button>
        ) : (
          <span />
        )}
        <PageContextProvider value={context}>
          <Estimate className="text-center" />
        </PageContextProvider>
        {next ? (
          <Button size="lg" disabled={busy} onClick={() => void open(next)}>
            {busy && <Spinner data-icon="inline-start" />}
            {m.next}
          </Button>
        ) : editing ? (
          <Button size="lg" variant="outline" render={<Link to="/" />}>
            {m.myPages}
          </Button>
        ) : (
          <Button size="lg" render={<Link to={base} />}>
            {m.manage}
          </Button>
        )}
      </StepBar>
    </div>
  )
}

function LoadedSetup({ base, step }: { base: string; step: string }) {
  const { data, error, reload } = useApi(base, pageDataSchema)
  usePageTitle(data ? data.page.title || data.page.slug : null)
  if (error === "not_found") return <Navigate to={base} replace />
  if (!data) return error ? <LoadError error={error} onRetry={reload} /> : <CardsSkeleton />
  return <Setup context={{ data, reload, base }} step={step} />
}

/** Making a page step by step. The tabs on the page itself show the same sections, for later changes. */
export function SetupScreen() {
  const { id = "", step = "look" } = useParams()
  if (!/^\d+$/.test(id)) return <Navigate to="/" replace />
  return <LoadedSetup key={id} base={`/pages/${id}`} step={step} />
}
