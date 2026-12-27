import { useId, useState, type ReactNode } from "react"
import { asksGifts, contentOf, type HideablePart, isRequiredPart, partOfDetail, partsOf } from "@domain/occasion-content"
import { youtubeLink } from "@domain/youtube"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { m } from "@/lib/i18n"
import { EventsSection, GiftsSection, NumbersSection, PeopleSection, StoriesSection, storyDate } from "./content-lists"
import { GallerySection } from "./content-media"
import { DetailsSection } from "./content-tab"
import { OccasionSection } from "./occasion-section"
import { InRowContext, Section, usePage, type PageData } from "./page-kit"
import { partName, useParts } from "./parts-section"
import { SigningSection } from "./signing-section"
import { VideoSection } from "./video-section"
import { VoiceSection } from "./voice-section"

/** What a part holds now, in a few words. undefined: there is nothing to say about it. */
function partSummary(part: HideablePart, { page, content, photos, voiceKey, video }: PageData): string | undefined {
  switch (part) {
    case "opening":
      return page.openingText
    case "message":
      return page.message
    case "closing":
      return page.closingText
    case "people":
      return content.people.map((person) => person.fullName).join(", ")
    case "events":
      return content.events.map((event) => event.title).join(", ")
    case "stories":
      return content.stories.map((story) => story.title).join(", ")
    case "gifts":
      return content.gifts.map((gift) => gift.provider).join(", ")
    case "gallery": {
      const count = photos.filter(({ kind }) => kind === "gallery").length
      return count > 0 ? m.photoCount(count) : ""
    }
    case "video":
      return video ? "✓" : page.youtubeId ? youtubeLink(page.youtubeId) : ""
    case "rsvp":
      return page.rsvpDeadline ? storyDate(page.rsvpDeadline) : undefined
    case "voice":
      return voiceKey ? "✓" : ""
    case "notes":
    case "countdown":
      return undefined
    default:
      return contentOf(page.occasion)
        .details.filter((name) => partOfDetail(name) === part)
        .map((name) => page.details[name])
        .filter(Boolean)
        .join(", ")
  }
}

function partEditor(part: HideablePart): ReactNode {
  switch (part) {
    case "opening":
    case "message":
    case "closing":
    case "rsvp":
      return <DetailsSection only={part} />
    case "people":
      return <PeopleSection />
    case "events":
      return <EventsSection />
    case "stories":
      return <StoriesSection />
    case "gifts":
      return <GiftsSection />
    case "gallery":
      return <GallerySection />
    case "video":
      return <VideoSection />
    case "voice":
      return <VoiceSection />
    case "notes":
      return <SigningSection />
    case "countdown":
      return null
    default:
      return <OccasionSection part={part} />
  }
}

type RowProps = {
  name: string
  /** Empty: not filled in. Left out: nothing to say. */
  summary?: string | undefined
  required?: boolean
  /** Left out for what is always on the page. */
  toggle?: { on: boolean; busy: boolean; set: (on: boolean) => void }
  editor?: ReactNode
}

function ContentRow({ name, summary, required, toggle, editor }: RowProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  // Built on first opening and kept after that, so closing a row does not lose what was typed.
  const [wasOpen, setWasOpen] = useState(false)
  const isOn = toggle?.on ?? true
  const change = (next: boolean) => {
    setOpen(next)
    if (next) setWasOpen(true)
  }
  return (
    <Collapsible open={open && isOn} onOpenChange={change} role="listitem">
      <Item size="sm" className="min-h-14 flex-nowrap px-0">
        <ItemContent className="min-w-0 gap-0.5">
          <ItemTitle className="line-clamp-none w-auto">{toggle ? <Label htmlFor={id}>{name}</Label> : name}</ItemTitle>
          {isOn && summary !== undefined && <ItemDescription className="line-clamp-1 text-start [overflow-wrap:anywhere]">{summary || m.notFilled}</ItemDescription>}
        </ItemContent>
        <ItemActions className="shrink-0">
          {required && !summary && <Badge variant="outline">{m.required}</Badge>}
          {editor && isOn && <CollapsibleTrigger render={<Button size="sm" variant="outline" aria-label={`${open ? m.close : m.edit}: ${name}`} />}>{open ? m.close : m.edit}</CollapsibleTrigger>}
          {toggle && <Switch id={id} checked={toggle.on} disabled={toggle.busy} onCheckedChange={toggle.set} />}
        </ItemActions>
      </Item>
      {editor && wasOpen && (
        <CollapsibleContent keepMounted className="pt-1 pb-6 data-closed:hidden">
          <InRowContext value={true}>{editor}</InRowContext>
        </CollapsibleContent>
      )}
    </Collapsible>
  )
}

/** The whole page on one screen, in the order guests read it. */
export function ContentRows() {
  const { data } = usePage()
  const { occasion, title, senderName } = data.page
  const { busy, isOn, setPart, wishes } = useParts()
  const parts = partsOf(occasion)
  // Gifts an older page still holds, though its occasion no longer asks for them.
  const hasOldGifts = !asksGifts(occasion) && data.content.gifts.length > 0
  return (
    <Section title={m.partsTitle} description={m.partsIntro}>
      <ItemGroup className="gap-0 divide-y">
        <ContentRow name={m.mainText} summary={[title, senderName].filter(Boolean).join(", ")} editor={<DetailsSection only="main" />} />
        {data.page.format === "wrapped" && <ContentRow name={m.numbersTitle} summary={data.content.numbers.map(({ value }) => value).join(", ")} editor={<NumbersSection />} />}
        {parts.flatMap((part) => {
          const required = isRequiredPart(part)
          const row = (
            <ContentRow
              key={part}
              name={partName(occasion, part)}
              summary={partSummary(part, data)}
              required={required}
              editor={partEditor(part)}
              {...(!required && { toggle: { on: isOn(part), busy, set: (on: boolean) => setPart(part, on) } })}
            />
          )
          // The wishes come just before the closing words, as on the page.
          return part === "closing" ? [<ContentRow key="wishes" name={wishes.name} toggle={{ on: wishes.on, busy, set: wishes.set }} />, row] : [row]
        })}
        {hasOldGifts && <ContentRow name={m.giftsTitle} summary={partSummary("gifts", data)} editor={<GiftsSection />} />}
      </ItemGroup>
    </Section>
  )
}
