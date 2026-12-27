import { useState, type FormEvent } from "react"
import { useNavigate, useSearchParams } from "react-router"
import { z } from "zod"
import { isOccasion, OCCASIONS, type Occasion, type PageKind } from "@domain/occasions"
import { formatChoices, ownFormats, type PageFormat } from "@domain/page-formats"
import { usePageTitle } from "@/app/dashboard-layout"
import { DemoDialog } from "@/components/demo-dialog"
import { FormatChoices } from "@/components/format-choices"
import { TextField } from "@/components/form-fields"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { OccasionPicture } from "@/components/occasion-picture"
import { ThemePicture } from "@/components/theme-picture"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { api } from "@/lib/api"
import { formatPrice, m, messageText, occasionName, site } from "@/lib/i18n"
import { occasionsOf } from "@/lib/occasions"
import { templatesSchema } from "@/lib/templates"
import { useApi } from "@/lib/use-api"
import { Section } from "@/screens/page/page-kit"
import { PageSteps, StepBar, stepTitles } from "@/screens/page/page-steps"

const createdSchema = z.object({ id: z.number() })

/** Invitations and greeting cards part here; nothing after this step mixes them. */
function ProductChoice({ kind, onChange }: { kind: PageKind; onChange: (kind: PageKind) => void }) {
  const products = [
    ["invitation", site.kindInvitation, m.invitationHint],
    ["card", site.kindCard, m.cardHint],
  ] as const
  return (
    <RadioGroup value={kind} onValueChange={(next) => onChange(next === "card" ? "card" : "invitation")} aria-label={m.productTitle} className="sm:grid-cols-2">
      {products.map(([value, name, hint]) => (
        <Item key={value} variant="outline" className="p-0 has-data-checked:border-primary">
          <Label className="flex-1 cursor-pointer items-start gap-3 px-4 py-3 leading-normal">
            <RadioGroupItem value={value} className="mt-1" />
            <ItemContent className="gap-0">
              <ItemTitle className="text-base">{name}</ItemTitle>
              <ItemDescription className="line-clamp-none text-start">{hint}</ItemDescription>
            </ItemContent>
          </Label>
        </Item>
      ))}
    </RadioGroup>
  )
}

function OccasionChoice({ kind, value, onChange }: { kind: PageKind; value: Occasion; onChange: (occasion: Occasion) => void }) {
  return (
    <RadioGroup value={value} onValueChange={(next) => isOccasion(next) && onChange(next)} aria-label={m.occasion} className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
      {occasionsOf(kind).map((occasion) => (
        <Item key={occasion} variant="outline" className="overflow-hidden p-0 has-data-checked:border-primary has-data-checked:ring-1 has-data-checked:ring-primary">
          <Label className="flex-1 cursor-pointer flex-col items-stretch gap-0 leading-normal">
            <OccasionPicture occasion={occasion} className="w-full" />
            <span className="flex items-center gap-2 p-3">
              <RadioGroupItem value={occasion} />
              {occasionName(occasion)}
            </span>
          </Label>
        </Item>
      ))}
    </RadioGroup>
  )
}

/** Every template; the first free one is chosen until the owner picks, as on the server. */
function TemplateChoice({ occasion, format, value, onChange }: { occasion: Occasion; format: PageFormat; value: number | undefined; onChange: (id: number) => void }) {
  const { data, error, reload } = useApi(`/templates/${occasion}`, templatesSchema)
  if (!data) return error ? <LoadError error={error} onRetry={reload} /> : <CardsSkeleton />
  const { templates, prices } = data
  const first = templates.find(({ tier }) => tier === "free")
  return (
    <RadioGroup value={String(value ?? first?.id)} onValueChange={(next) => onChange(Number(next))} aria-label={m.template} className="grid-cols-[repeat(auto-fill,minmax(min(9rem,45%),1fr))]">
      {templates.map((template) => (
        <Item key={template.id} variant="outline" className="flex-col flex-nowrap items-stretch gap-0 p-0 has-data-checked:border-primary">
          <Label className="flex-1 cursor-pointer flex-col items-center justify-start gap-2 p-3 text-center leading-normal">
            <ThemePicture theme={template.theme} occasion={occasion} className="aspect-4/5 h-auto w-full" />
            <span className="flex items-center gap-2">
              <RadioGroupItem value={String(template.id)} />
              {template.name}
            </span>
            {template.tier === "premium" && prices.theme > 0 && <span className="text-xs text-muted-foreground tabular-nums">+ {formatPrice(prices.theme, prices.currency)}</span>}
          </Label>
          <ItemActions className="justify-center px-3 pb-3">
            <DemoDialog occasion={occasion} template={template} format={format} />
          </ItemActions>
        </Item>
      ))}
    </RadioGroup>
  )
}

/** Product, then occasion, then look, then address: each step only offers what the one before allows. */
export function NewPageScreen() {
  usePageTitle(m.newPage)
  const navigate = useNavigate()
  // The catalog links here with the look already chosen.
  const [chosen] = useSearchParams()
  const chosenOccasion = chosen.get("occasion") ?? ""
  const start: Occasion = isOccasion(chosenOccasion) ? chosenOccasion : "wedding"
  const [occasion, setOccasion] = useState<Occasion>(start)
  const [format, setFormat] = useState<PageFormat>(formatChoices(start).find((choice) => choice === chosen.get("format")) ?? formatChoices(start)[0] ?? "scroll")
  const [templateId, setTemplateId] = useState<number | undefined>(Number(chosen.get("template")) || undefined)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [step, setStep] = useState<"kind" | "look">(chosen.has("template") ? "look" : "kind")
  const { kind } = OCCASIONS[occasion]
  const formats = ownFormats(occasion)
  const pickOccasion = (next: Occasion) => {
    setOccasion(next)
    setFormat(formatChoices(next)[0] ?? "scroll")
    setTemplateId(undefined)
  }
  const pickKind = (next: PageKind) => {
    const first = occasionsOf(next)[0]
    if (next !== kind && first) pickOccasion(first)
  }
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const slug = new FormData(event.currentTarget).get("slug")
    setSaving(true)
    const result = await api("/pages", createdSchema, { method: "POST", body: { occasion, slug, format, ...(templateId === undefined ? {} : { templateId }) } })
    setSaving(false)
    if (result.ok) navigate(format === "canvas" ? `/pages/${result.data.id}/design` : `/pages/${result.data.id}/setup/parts`)
    else setError(messageText(result.code))
  }
  const steps = stepTitles(kind).map(([id, title]) => ({
    id,
    title,
    state: id === step ? ("current" as const) : id === "kind" ? ("done" as const) : ("todo" as const),
    onOpen: id === "kind" ? () => setStep("kind") : id === "look" ? () => setStep("look") : undefined,
  }))
  if (step === "kind") {
    return (
      <div className="flex w-full flex-1 flex-col gap-6">
        <PageSteps steps={steps} />
        <Section title={m.productTitle}>
          <ProductChoice kind={kind} onChange={pickKind} />
        </Section>
        <Section title={m.occasion}>
          <OccasionChoice kind={kind} value={occasion} onChange={pickOccasion} />
        </Section>
        <StepBar>
          <span />
          <Button size="lg" onClick={() => setStep("look")}>
            {m.next}
          </Button>
        </StepBar>
      </div>
    )
  }
  return (
    <form onSubmit={(event) => void submit(event)} className="flex w-full flex-1 flex-col gap-6">
      <PageSteps steps={steps} />
      <Section title={m.format} description={m.formatIntro}>
        <FormatChoices formats={formats} value={format} onChange={setFormat} />
      </Section>
      {format !== "canvas" && (
        <Section title={m.template} description={m.lookHint}>
          <TemplateChoice key={occasion} occasion={occasion} format={format} value={templateId} onChange={setTemplateId} />
        </Section>
      )}
      <Section title={m.pageAddress} description={<bdi dir="ltr">{`${window.location.host}/u/…`}</bdi>}>
        <TextField label={m.pageAddress} name="slug" required maxLength={40} placeholder="budi-ani" aria-invalid={error ? true : undefined} />
        {error && <FieldError>{error}</FieldError>}
      </Section>
      <StepBar>
        <Button size="lg" variant="outline" onClick={() => setStep("kind")}>
          {m.back}
        </Button>
        <Button type="submit" size="lg" disabled={saving}>
          {saving && <Spinner data-icon="inline-start" />}
          {m.next}
        </Button>
      </StepBar>
    </form>
  )
}
