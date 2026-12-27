import { createContext, use, useRef, type FormEvent, type RefObject } from "react"
import { asksGifts, type HideablePart, usesStories } from "@domain/occasion-content"
import { OCCASIONS, type Occasion } from "@domain/occasions"
import { defaultTitle } from "@i18n/default-titles"
import { isLocale, LOCALES } from "@i18n/locales"
import { CheckboxField, formValues, SelectField, TextAreaField, TextField, type Option } from "@/components/form-fields"
import { DateField } from "@/components/date-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { locale, m } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { useStepForm } from "@/lib/use-step-save"
import { GiftsSection, NumbersSection, StoriesSection } from "./content-lists"
import { ContentRows } from "./content-rows"
import { OccasionSection } from "./occasion-section"
import { Section, usePage } from "./page-kit"
import { SigningSection } from "./signing-section"
import { VoiceSection } from "./voice-section"

const LOCALE_OPTIONS: readonly Option[] = Object.entries(LOCALES)

/** One piece of the main form, for its own row in the editor. */
export type DetailsPiece = "main" | "message" | "opening" | "closing" | "rsvp"

/** The page version the editor was opened with, shared by its pieces so that saving one is no conflict for the next. */
const LockVersionContext = createContext<RefObject<number> | null>(null)

/** The main form. Without `only` it holds every field, as in the setup steps. */
export function DetailsSection({ only }: { only?: DetailsPiece }) {
  const { data, reload, base } = usePage()
  const { page } = data
  const { busy, send } = useChange(reload)
  // The version these inputs were loaded with, not the latest one: another tab's edit must still count as a conflict.
  const own = useRef(page.lockVersion)
  const lockVersion = use(LockVersionContext) ?? own
  const shows = (piece: DetailsPiece) => only === undefined || only === piece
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
  const showsRsvp = !isCard && uses("rsvp") && shows("rsvp")
  // Fields that are not in the form keep their saved values.
  const save = async (element: HTMLFormElement) => {
    const { askFoodNote, ...values } = formValues(element)
    const kept = { locale: page.locale, title: page.title, senderName: page.senderName, message: page.message, openingText: page.openingText, closingText: page.closingText, rsvpDeadline: page.rsvpDeadline ?? "" }
    const saved = await send(`${base}/details`, { method: "PUT", body: { ...kept, ...values, askFoodNote: showsRsvp ? askFoodNote === "on" : page.askFoodNote, lockVersion: lockVersion.current } })
    if (saved) lockVersion.current += 1
    return saved
  }
  const inSteps = useStepForm(form, save)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void save(event.currentTarget)
  }
  return (
    <Section title={m.mainText} action={only !== "main" && only !== "rsvp" && <Button size="sm" variant="outline" onClick={fillExamples}>{m.useExample}</Button>}>
      <form ref={form} onSubmit={submit}>
        <FieldGroup>
          {shows("main") && (
            <>
              <SelectField label={m.pageLanguage} name="locale" options={LOCALE_OPTIONS} defaultValue={page.locale} />
              <TextField label={m.coverTitle} name="title" defaultValue={page.title} maxLength={120} placeholder={placeholder} />
              <TextField label={isCard ? m.senderName : m.hostName} name="senderName" defaultValue={page.senderName} maxLength={120} />
            </>
          )}
          {isCard && shows("message") && <TextAreaField label={m.greetingMessage} name="message" defaultValue={page.message} rows={5} maxLength={1000} />}
          {uses("opening") && shows("opening") && <TextAreaField label={m.openingText} name="openingText" defaultValue={page.openingText} maxLength={1000} />}
          {uses("closing") && shows("closing") && <TextAreaField label={m.closingText} name="closingText" defaultValue={page.closingText} maxLength={1000} />}
          {showsRsvp && (
            <>
              <DateField label={m.rsvpDeadline} name="rsvpDeadline" defaultValue={page.rsvpDeadline ?? ""} />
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

/** The stories, gallery and gifts this page uses: the ones its occasion asks for, and what older pages already hold. */
export function usePageParts() {
  const { page, content } = usePage().data
  const isUsed = (part: HideablePart) => !page.hiddenParts.includes(part)
  const isCard = page.kind === "card"
  return {
    isCard,
    numbers: page.format === "wrapped",
    stories: !isCard && isUsed("stories") && (usesStories(page.occasion) || content.stories.length > 0),
    voice: isCard && isUsed("voice"),
    notes: isCard && isUsed("notes"),
    gallery: isUsed("gallery"),
    video: isUsed("video"),
    gifts: isUsed("gifts") && (asksGifts(page.occasion) || content.gifts.length > 0),
  }
}

/** What the page says. A greeting card starts with its message; an invitation's own facts come first. */
export function WordsSections() {
  const { isCard, stories, gifts, voice, notes, numbers } = usePageParts()
  return (
    <>
      {isCard && <DetailsSection />}
      {numbers && <NumbersSection />}
      {voice && <VoiceSection />}
      <OccasionSection />
      {notes && <SigningSection />}
      {!isCard && <DetailsSection />}
      {stories && <StoriesSection />}
      {gifts && <GiftsSection />}
    </>
  )
}

/** Each part of the page on one row; its form opens on demand. */
export function ContentTab() {
  const lockVersion = useRef(usePage().data.page.lockVersion)
  return (
    <LockVersionContext value={lockVersion}>
      <ContentRows />
    </LockVersionContext>
  )
}
