import { useRef, useState, type FormEvent } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { z } from "zod"
import { asksGifts, type HideablePart, usesStories } from "@domain/occasion-content"
import { OCCASIONS, type Occasion } from "@domain/occasions"
import { defaultTitle } from "@i18n/default-titles"
import { isLocale, LOCALES } from "@i18n/locales"
import { CheckboxField, formValues, SelectField, TextAreaField, TextField, type Option } from "@/components/form-fields"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { api } from "@/lib/api"
import { locale, m, messageText } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { useStepForm } from "@/lib/use-step-save"
import { EventsSection, GiftsSection, PeopleSection, StoriesSection } from "./content-lists"
import { GallerySection } from "./content-media"
import { OccasionSection } from "./occasion-section"
import { Section, usePage } from "./page-kit"
import { PartsSection } from "./parts-section"

const LOCALE_OPTIONS: readonly Option[] = Object.entries(LOCALES)

function DetailsSection() {
  const { data, reload, base } = usePage()
  const { page } = data
  const { busy, send } = useChange(reload)
  // The version these inputs were loaded with, not the latest one: another tab's edit must still count as a conflict.
  const [lockVersion, setLockVersion] = useState(page.lockVersion)
  const isCard = page.kind === "card"
  const form = useRef<HTMLFormElement>(null)
  const fillExamples = () => {
    for (const [name, text] of [["message", data.starter.message], ["openingText", data.starter.opening], ["closingText", data.starter.closing]] as const) {
      const field = form.current?.elements.namedItem(name)
      // Only into empty fields; what the owner wrote stays.
      if (field instanceof HTMLTextAreaElement && !field.value.trim()) field.value = text
    }
  }
  const placeholder = Object.hasOwn(OCCASIONS, page.occasion) ? defaultTitle(isLocale(page.locale) ? page.locale : locale, page.occasion as Occasion) : undefined
  const uses = (part: HideablePart) => !page.hiddenParts.includes(part)
  // Fields of a switched-off part are not in the form, so their saved values go along unchanged.
  const save = async (element: HTMLFormElement) => {
    const { askFoodNote, ...values } = formValues(element)
    const kept = { openingText: page.openingText, closingText: page.closingText, rsvpDeadline: page.rsvpDeadline ?? "" }
    const saved = await send(`${base}/details`, { method: "PUT", body: { ...kept, ...values, askFoodNote: uses("rsvp") ? askFoodNote === "on" : page.askFoodNote, lockVersion } })
    if (saved) setLockVersion(lockVersion + 1)
    return saved
  }
  const inSteps = useStepForm(form, save)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void save(event.currentTarget)
  }
  return (
    <Section title={m.mainText} action={<Button size="sm" variant="outline" onClick={fillExamples}>{m.useExample}</Button>}>
      <form ref={form} onSubmit={submit}>
        <FieldGroup>
          <SelectField label={m.pageLanguage} name="locale" options={LOCALE_OPTIONS} defaultValue={page.locale} />
          <TextField label={m.coverTitle} name="title" defaultValue={page.title} maxLength={120} placeholder={placeholder} />
          <TextField label={isCard ? m.senderName : m.hostName} name="senderName" defaultValue={page.senderName} maxLength={120} />
          {isCard && <TextAreaField label={m.greetingMessage} name="message" defaultValue={page.message} rows={5} maxLength={1000} />}
          {uses("opening") && <TextAreaField label={m.openingText} name="openingText" defaultValue={page.openingText} maxLength={1000} />}
          {uses("closing") && <TextAreaField label={m.closingText} name="closingText" defaultValue={page.closingText} maxLength={1000} />}
          {!isCard && uses("rsvp") && (
            <>
              <TextField label={m.rsvpDeadline} name="rsvpDeadline" type="date" defaultValue={page.rsvpDeadline ?? ""} />
              <CheckboxField label={m.askFoodNote} name="askFoodNote" defaultChecked={page.askFoodNote} />
            </>
          )}
          {!inSteps && (
            <Button type="submit" disabled={busy} className="self-start">
              {m.save}
            </Button>
          )}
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

/** The stories, gallery and gifts this page uses: the ones its occasion asks for, and what older pages already hold. */
export function usePageParts() {
  const { page, content } = usePage().data
  const isUsed = (part: HideablePart) => !page.hiddenParts.includes(part)
  const isCard = page.kind === "card"
  return {
    isCard,
    stories: !isCard && isUsed("stories") && (usesStories(page.occasion) || content.stories.length > 0),
    gallery: isUsed("gallery"),
    gifts: isUsed("gifts") && (asksGifts(page.occasion) || content.gifts.length > 0),
  }
}

/** What the page says. A greeting card starts with its message; an invitation's own facts come first. */
export function WordsSections() {
  const { isCard, stories, gifts } = usePageParts()
  return (
    <>
      {isCard && <DetailsSection />}
      <OccasionSection />
      {!isCard && <DetailsSection />}
      {stories && <StoriesSection />}
      {gifts && <GiftsSection />}
    </>
  )
}

export function ContentTab() {
  const { isCard, gallery } = usePageParts()
  return (
    <>
      <PartsSection />
      {!isCard && <PeopleSection />}
      {!isCard && <EventsSection />}
      <WordsSections />
      {gallery && <GallerySection />}
      <DuplicateSection />
    </>
  )
}
