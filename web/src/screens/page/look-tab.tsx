import { themePrice } from "@domain/billing"
import { is3D } from "@domain/themes"
import { useState } from "react"
import { ownFormats } from "@domain/page-formats"
import { tintsOf } from "@domain/theme-tints"
import { themeSpec, type PageTheme } from "@domain/themes"
import { FormatChoices } from "@/components/format-choices"
import { ThemePicture } from "@/components/theme-picture"
import { TintDots } from "@/components/tint-dots"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemFooter, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { formatPrice, locale, m, site } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { useStepSave } from "@/lib/use-step-save"
import { DesignSection } from "../design/design-section"
import { CoverPhotoSection, MusicSection } from "./content-media"
import { NameFontSection } from "./name-font-section"
import { Section, usePage } from "./page-kit"

const countryNames = new Intl.DisplayNames([locale], { type: "region" })
/** Where the drawing is from or what it shows, and whether the cover has depth. */
function templateDetail(theme: PageTheme): string {
  const { country, depth } = themeSpec(theme)
  return `${country ? countryNames.of(country) : (m.themes as Record<string, string>)[theme]}, ${depth.toUpperCase()}`
}

function FormatSection() {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  const { id, occasion, format } = data.page
  const [picked, setPicked] = useState(format)
  const save = () => send(`${base}/format`, { method: "PUT", body: { format: picked } })
  const inSteps = useStepSave(async () => picked === format || save())
  return (
    <Section title={m.format} description={m.formatIntro}>
      <FormatChoices
        formats={ownFormats(occasion, format)}
        value={picked}
        onChange={setPicked}
        action={(choice) => (
          <Button size="sm" variant="ghost" render={<a href={`/dashboard/p/${id}/preview?format=${choice}`} target="_blank" rel="noopener noreferrer" aria-label={`${m.preview}: ${site.formats[choice]}`} />}>
            {m.preview}
          </Button>
        )}
      />
      {!inSteps && (
        <Button disabled={busy || picked === format} className="self-start" onClick={() => void save()}>
          {m.save}
        </Button>
      )}
    </Section>
  )
}

function TemplateSection() {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  const { id, occasion, templateId, tint } = data.page
  const [picked, setPicked] = useState({ templateId, tint })
  const isSaved = picked.templateId === templateId && picked.tint === tint
  const save = () => send(`${base}/template`, { method: "PUT", body: picked })
  const inSteps = useStepSave(async () => isSaved || save())
  if (data.templates.length < 2) return null
  return (
    <Section title={m.template} description={m.templateIntro}>
      <RadioGroup value={String(picked.templateId)} onValueChange={(next) => setPicked({ templateId: Number(next), tint: "" })} aria-label={m.template} className="sm:grid-cols-2 2xl:grid-cols-3">
        {data.templates.map((template) => {
          const color = template.id === picked.templateId ? picked.tint : ""
          return (
            <Item key={template.id} variant="outline" className="p-0 pe-2 has-data-checked:border-primary">
              <Label className="min-h-14 min-w-0 flex-1 cursor-pointer gap-3 px-3 py-2 leading-normal">
                <RadioGroupItem value={String(template.id)} />
                <ItemMedia>
                  <ThemePicture theme={template.theme} occasion={occasion} tint={color} className="h-20 w-16" />
                </ItemMedia>
                <ItemContent className="min-w-0 gap-0">
                  <ItemTitle>{template.name}</ItemTitle>
                  {template.suits && <Badge variant="secondary" className="h-auto max-w-full shrink text-start whitespace-normal">{m.suits}</Badge>}
                  <ItemDescription className="text-start">{templateDetail(template.theme)}</ItemDescription>
                  {themePrice(template, data.prices) > 0 && <ItemDescription className="text-start">{`${site.billItems.theme}${is3D(template.theme) ? " 3D" : ""}, ${formatPrice(themePrice(template, data.prices), data.prices.currency)}`}</ItemDescription>}
                </ItemContent>
              </Label>
              <ItemActions>
                <Button
                  size="sm"
                  variant="ghost"
                  render={<a href={`/dashboard/p/${id}/preview?${new URLSearchParams({ template: String(template.id), tint: color })}`} target="_blank" rel="noopener noreferrer" aria-label={`${m.preview}: ${template.name}`} />}
                >
                  {m.preview}
                </Button>
              </ItemActions>
              {tintsOf(template.theme).length > 1 && (
                <ItemFooter className="justify-start ps-10 pb-2">
                  <TintDots theme={template.theme} value={color} onChange={(next) => setPicked({ templateId: template.id, tint: next })} />
                </ItemFooter>
              )}
            </Item>
          )
        })}
      </RadioGroup>
      {!inSteps && (
        <Button disabled={busy || isSaved} className="self-start" onClick={() => void save()}>
          {m.save}
        </Button>
      )}
    </Section>
  )
}

export function LookSections() {
  // A drawn card has its own letters and colors.
  const isDrawn = usePage().data.page.format === "canvas"
  return (
    <>
      <FormatSection />
      {isDrawn ? <DesignSection /> : <TemplateSection />}
      {!isDrawn && <NameFontSection />}
    </>
  )
}

/** How the page looks and sounds; what it says is on the content tab. */
export function LookTab() {
  const isDrawn = usePage().data.page.format === "canvas"
  return (
    <>
      <LookSections />
      {!isDrawn && <CoverPhotoSection />}
      <MusicSection />
    </>
  )
}
