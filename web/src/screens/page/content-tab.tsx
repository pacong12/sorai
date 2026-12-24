import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { z } from "zod"
import { OCCASIONS, type Occasion } from "@domain/occasions"
import { isSceneTheme, SCENES } from "@domain/themes"
import { LOCALES } from "@i18n/locales"
import themeColors from "@/assets/art/theme-colors.json"
import { formValues, SelectField, TextAreaField, TextField, type Option } from "@/components/form-fields"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { api } from "@/lib/api"
import { locale, m, messageText } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { EventsSection, GiftsSection, PeopleSection, StoriesSection } from "./content-lists"
import { MusicSection, PhotosSection } from "./content-media"
import { Section, usePage } from "./page-kit"

const LOCALE_OPTIONS: readonly Option[] = Object.entries(LOCALES)
const SWATCHES: Record<string, string[]> = themeColors

function ThemeSwatch({ theme }: { theme: string }) {
  const [ground, ...colors] = SWATCHES[theme] ?? []
  return (
    <span aria-hidden="true" className="flex shrink-0 gap-1 rounded-md border p-1.5" style={{ background: ground }}>
      {colors.map((color) => (
        <span key={color} className="size-4 rounded-full" style={{ background: color }} />
      ))}
    </span>
  )
}

const themeName = (theme: string) => (m.themes as Record<string, string>)[theme] ?? theme

const SCENE_THUMBNAILS = Object.fromEntries(
  Object.entries(import.meta.glob<string>("../../assets/scenes/*.svg", { eager: true, query: "?url", import: "default" })).map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1, -".svg".length), url]),
)
const countryNames = new Intl.DisplayNames([locale], { type: "region" })
/** Country templates say where they are from and whether the cover has depth. */
const templateDetail = (theme: string) => (isSceneTheme(theme) ? `${countryNames.of(SCENES[theme].country)}, ${SCENES[theme].depth.toUpperCase()}` : themeName(theme))

function TemplateSection() {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  if (data.templates.length < 2) return null
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void send(`${base}/template`, { method: "PUT", body: { templateId: Number(formValues(event.currentTarget).templateId) } })
  }
  return (
    <Section title={m.template}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="sr-only">{m.template}</legend>
          {data.templates.map((template) => (
            <div key={template.id} className="flex min-w-0 items-center rounded-lg border pe-2 has-checked:border-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
              <label className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 py-2 has-disabled:cursor-not-allowed">
                <input type="radio" name="templateId" value={template.id} defaultChecked={template.id === data.page.templateId} disabled={!template.allowed} required className="size-4 accent-primary" />
                {isSceneTheme(template.theme) ? <img src={SCENE_THUMBNAILS[template.theme]} alt="" loading="lazy" className="h-20 w-16 shrink-0 rounded-md object-cover" /> : <ThemeSwatch theme={template.theme} />}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{template.name}</span>
                  <span className="block text-sm text-muted-foreground">{templateDetail(template.theme)}</span>
                  {!template.allowed && <span className="block text-sm text-muted-foreground">{m.tiers[template.tier]}</span>}
                </span>
              </label>
              <Button
                size="sm"
                variant="ghost"
                render={<a href={`/dashboard/p/${data.page.id}/preview?template=${template.id}`} target="_blank" rel="noopener noreferrer" aria-label={`${m.preview}: ${template.name}`} />}
              >
                {m.preview}
              </Button>
            </div>
          ))}
        </fieldset>
        <Button type="submit" disabled={busy} className="self-start">
          {m.save}
        </Button>
      </form>
    </Section>
  )
}

function DetailsSection() {
  const { data, reload, base } = usePage()
  const { page } = data
  const { busy, send } = useChange(reload)
  // The version these inputs were loaded with, not the latest one: another tab's edit must still count as a conflict.
  const [lockVersion, setLockVersion] = useState(page.lockVersion)
  const isCard = page.kind === "card"
  const placeholder = Object.hasOwn(OCCASIONS, page.occasion) ? OCCASIONS[page.occasion as Occasion].defaultTitle : undefined
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { allowWishes, ...values } = formValues(event.currentTarget)
    const saved = await send(`${base}/details`, { method: "PUT", body: { ...values, allowWishes: allowWishes === "on", lockVersion } })
    if (saved) setLockVersion(lockVersion + 1)
  }
  return (
    <Section title={m.mainText}>
      <form onSubmit={(event) => void submit(event)}>
        <FieldGroup>
          <SelectField label={m.pageLanguage} name="locale" options={LOCALE_OPTIONS} defaultValue={page.locale} />
          <TextField label={m.coverTitle} name="title" defaultValue={page.title} maxLength={120} placeholder={placeholder} />
          <TextField label={isCard ? m.senderName : m.hostName} name="senderName" defaultValue={page.senderName} maxLength={120} />
          {isCard && <TextAreaField label={m.greetingMessage} name="message" defaultValue={page.message} rows={5} maxLength={1000} />}
          <TextAreaField label={m.openingText} name="openingText" defaultValue={page.openingText} maxLength={1000} />
          <TextAreaField label={m.closingText} name="closingText" defaultValue={page.closingText} maxLength={1000} />
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="allowWishes" defaultChecked={page.allowWishes} className="size-4 accent-primary" />
            {m.showWishForm}
          </label>
          <Button type="submit" disabled={busy} className="self-start">
            {m.save}
          </Button>
        </FieldGroup>
      </form>
    </Section>
  )
}

function DuplicateSection() {
  const { data, base } = usePage()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { slug = "" } = formValues(event.currentTarget)
    setBusy(true)
    const result = await api(`${base}/duplicate`, z.object({ id: z.number() }), { method: "POST", body: { slug } })
    setBusy(false)
    if (!result.ok) return toast.error(messageText(result.code))
    toast.success(messageText("ok_duplicated"))
    navigate(`/pages/${result.data.id}`)
  }
  return (
    <Section title={m.duplicateTitle} description={m.duplicateIntro}>
      <form onSubmit={(event) => void submit(event)}>
        <FieldGroup>
          <TextField label={m.newAddress} name="slug" required maxLength={40} placeholder={`${data.page.slug}-2`.slice(-40)} />
          <Button type="submit" variant="outline" disabled={busy} className="self-start">
            {m.duplicate}
          </Button>
        </FieldGroup>
      </form>
    </Section>
  )
}

export function ContentTab() {
  const { data } = usePage()
  const isCard = data.page.kind === "card"
  return (
    <>
      <PeopleSection />
      {!isCard && <EventsSection />}
      <DetailsSection />
      <TemplateSection />
      <PhotosSection />
      <MusicSection />
      {!isCard && <StoriesSection />}
      <GiftsSection />
      <DuplicateSection />
    </>
  )
}
