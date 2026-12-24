import { useId, useState } from "react"
import { contentOf, isRequiredPart, partOfDetail, partsOf, type HideablePart, type PagePart } from "@domain/occasion-content"
import { Badge } from "@/components/ui/badge"
import { Item, ItemActions, ItemContent, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { m } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { Section, usePage } from "./page-kit"

/** Parts that have a name of their own in the editor; the others are called by their fields. */
const NAMES: Partial<Record<HideablePart, string>> = {
  opening: m.openingText,
  message: m.greetingMessage,
  people: m.peopleTitle,
  facts: m.partFacts,
  countdown: m.partCountdown,
  events: m.eventsTitle,
  stories: m.storiesTitle,
  gallery: m.gallery,
  gifts: m.giftsTitle,
  rsvp: m.rsvpTitle,
  closing: m.closingText,
}

function partName(occasion: string, part: HideablePart): string {
  const details = contentOf(occasion).details.filter((key) => partOfDetail(key) === (part as PagePart))
  return NAMES[part] ?? m.details[details[0] ?? "quote"]
}

function PartRow({ name, on, required, busy, onChange }: { name: string; on: boolean; required?: boolean; busy: boolean; onChange?: (on: boolean) => void }) {
  const id = useId()
  return (
    <Item role="listitem" size="sm" className="min-h-11 flex-nowrap px-0">
      <ItemContent className="min-w-0">
        <ItemTitle>
          <Label htmlFor={id}>{name}</Label>
        </ItemTitle>
      </ItemContent>
      <ItemActions>
        {required && <Badge variant="outline">{m.required}</Badge>}
        <Switch id={id} checked={on} disabled={busy || required} onCheckedChange={(next) => onChange?.(next)} />
      </ItemActions>
    </Item>
  )
}

/** Only the parts this occasion has. A switched-off part leaves the editor and the page; its content stays. */
export function PartsSection() {
  const { data, reload, base } = usePage()
  const { send } = useChange(reload)
  const { occasion, kind, hiddenParts, allowWishes } = data.page
  const [busy, setBusy] = useState(false)
  const save = async (hidden: readonly string[], wishes: boolean) => {
    setBusy(true)
    await send(`${base}/parts`, { method: "PUT", body: { hidden, allowWishes: wishes } })
    setBusy(false)
  }
  const wishes = <PartRow key="wishes" name={kind === "card" ? m.allowReplies : m.showWishForm} on={allowWishes} busy={busy} onChange={(on) => void save(hiddenParts, on)} />
  return (
    <Section title={m.partsTitle} description={m.partsIntro}>
      <ItemGroup className="gap-0 divide-y">
        {partsOf(occasion).flatMap((part) => {
          const row = (
            <PartRow
              key={part}
              name={partName(occasion, part)}
              on={!hiddenParts.includes(part)}
              required={isRequiredPart(part)}
              busy={busy}
              onChange={(on) => void save(on ? hiddenParts.filter((name) => name !== part) : [...hiddenParts, part], allowWishes)}
            />
          )
          // The wishes come just before the closing words, as on the page.
          return part === "closing" ? [wishes, row] : [row]
        })}
      </ItemGroup>
    </Section>
  )
}
