import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import { z } from "zod"
import { cardSchema, fontsIn, SHEET_WIDTH, sheetOf, sizeOf } from "@domain/design/model"
import { OCCASIONS, type Occasion } from "@domain/occasions"
import { FormDialog } from "@/components/form-dialog"
import { TextField } from "@/components/form-fields"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { KindChoice } from "@/components/kind-choice"
import { OccasionChoice } from "@/components/occasion-choice"
import { PageStatusBadge } from "@/components/page-status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { api } from "@/lib/api"
import { m, messageText, occasionName } from "@/lib/i18n"
import { useApi } from "@/lib/use-api"
import { SheetDrawing } from "@/screens/design/drawing"
import { useFonts } from "@/screens/design/use-fonts"
import { isInSteps } from "@/screens/page/missing-parts"

const designSchema = z.object({
  id: z.number(),
  slug: z.string(),
  occasion: z.string(),
  status: z.enum(["draft", "published", "archived", "suspended"]),
  title: z.string(),
  senderName: z.string(),
  publishedAt: z.string().nullable(),
  sheets: z.number(),
  /** A card of only its first sheet; null = nothing drawn yet. */
  front: cardSchema.nullable(),
})
const designsSchema = z.object({ designs: z.array(designSchema) })
type DesignRow = z.infer<typeof designSchema>

/** Occasion and address, and straight on to the canvas. */
function NewDesign() {
  const navigate = useNavigate()
  const [occasion, setOccasion] = useState<Occasion>("wedding")
  const { kind } = OCCASIONS[occasion]
  const create = async (form: HTMLFormElement) => {
    const result = await api("/pages", z.object({ id: z.number() }), { method: "POST", body: { occasion, slug: new FormData(form).get("slug"), format: "canvas" } })
    if (result.ok) navigate(`/pages/${result.data.id}/design`)
    else toast.error(messageText(result.code))
    return result.ok
  }
  return (
    <FormDialog title={m.newDesign} description={m.noDesignsIntro} submitLabel={m.openCanvas} onSave={create} trigger={<Button>{m.newDesign}</Button>}>
      <div className="-m-1 max-h-[45dvh] overflow-y-auto p-1">
        <KindChoice kind={kind} onChange={(next) => setOccasion(next === "card" ? "birthday_card" : "wedding")} className="mb-3" />
        <OccasionChoice key={kind} kind={kind} value={occasion} onChange={setOccasion} className="lg:grid-cols-3" />
      </div>
      <TextField label={`${m.pageAddress} (${window.location.host}/u/…)`} name="slug" required maxLength={40} placeholder={kind === "card" ? "kartu-rina" : "budi-ani"} />
    </FormDialog>
  )
}

function DesignTile({ design }: { design: DesignRow }) {
  const { id, front, status, senderName } = design
  const [sheet] = front?.sheets ?? []
  const title = design.title || design.slug
  // What is over can still be looked at, but not drawn on.
  const isOpen = status === "draft" || status === "published"
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <Link to={isOpen ? `/pages/${id}/design` : `/pages/${id}`} aria-label={isOpen ? `${m.openCanvas}: ${title}` : title} className="grid h-64 place-items-center overflow-hidden bg-muted p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
        {front && sheet ? (
          <div className="h-56 shadow-md" style={{ aspectRatio: `${SHEET_WIDTH} / ${sheetOf({ size: sizeOf(front, sheet) }).height}` }} inert>
            <SheetDrawing sheet={sheet} size={sizeOf(front, sheet)} names={{ guest: null, sender: senderName }} />
          </div>
        ) : (
          <span className="grid aspect-9/16 h-56 place-items-center bg-background p-3 text-center text-sm text-muted-foreground shadow-md">{m.openCanvas}</span>
        )}
      </Link>
      <CardContent className="flex flex-1 items-start justify-between gap-2 p-4">
        <div className="min-w-0">
          <p className="truncate font-medium">{title}</p>
          <p className="truncate text-muted-foreground">{occasionName(design.occasion)}</p>
          <p className="truncate text-muted-foreground"><bdi dir="ltr">/u/{design.slug}</bdi></p>
        </div>
        <PageStatusBadge status={status} />
      </CardContent>
      <CardFooter className="gap-2 px-4 py-3">
        {isOpen && <Button size="sm" render={<Link to={`/pages/${id}/design`} />}>{m.openCanvas}</Button>}
        <Button size="sm" variant="outline" render={<Link to={`/pages/${id}`} />}>{isInSteps(design) ? m.resume : m.manage}</Button>
      </CardFooter>
    </Card>
  )
}

/** T-103, T-112: every card and invitation its owner draws, apart from the list of all pages where they are among the others. */
export function DesignsScreen() {
  const { data, error, reload } = useApi("/designs", designsSchema)
  const designs = data?.designs ?? []
  useFonts(designs.flatMap(({ front }) => front?.sheets.flatMap(({ elements }) => fontsIn(elements)) ?? []))
  if (!data) return error ? <LoadError error={error} onRetry={reload} /> : <CardsSkeleton />
  if (designs.length === 0)
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{m.noDesigns}</EmptyTitle>
          <EmptyDescription>{m.noDesignsIntro}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent><NewDesign /></EmptyContent>
      </Empty>
    )
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">{m.designsIntro}</p>
        <NewDesign />
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-4">
        {designs.map((design) => <li key={design.id} className="grid"><DesignTile design={design} /></li>)}
      </ul>
    </div>
  )
}
