import { type Child, useContext } from "hono/jsx";
import { eventInstant } from "../../domain/datetime";
import { contentOf, type PagePart } from "../../domain/occasion-content";
import type { PublicMessages } from "../../i18n/public-messages";
import type { PageMedia } from "../../modules/media/media.repository";
import type { EventRow, PageContent } from "../../modules/pages/page-content.repository";
import type { PageRow } from "../../modules/pages/pages.repository";
import { bodyOf } from "../scenes/body";
import { Countdown } from "../ui";
import type { WishRow } from "../../modules/responses/responses.repository";
import { EventsBlock, GiftsBlock, NotesBlock, PeopleBlock, StoriesBlock, TextBlock, ThemeContext } from "./blocks";
import { GalleryBlock } from "./gallery";
import { BigLine, ContactBlock, FactsBlock, hasFacts, LinesBlock, occasionLine, PassageBlock, QuoteBlock, YearsBlock } from "./occasion-blocks";
import type { Viewer } from "./page-view";
import { VideoBlock } from "./video";
import { VoiceBlock } from "./voice";

/** ISO instant of the first event that has not started yet. */
function nextEventInstant(events: EventRow[], now: string): string | null {
  const nowMs = Date.parse(now);
  const upcoming = events
    .map((event) => eventInstant(event.startsAt, event.timezone))
    .filter((instant): instant is Date => instant !== null && instant.getTime() > nowMs)
    .sort((a, b) => a.getTime() - b.getTime());
  return upcoming[0]?.toISOString() ?? null;
}

/** Themes with a band set the events on a dark stage across the screen. */
function Stage({ isWide, children }: { isWide: boolean; children: Child }) {
  const band = bodyOf(useContext(ThemeContext))?.band;
  if (!band || !isWide) return children;
  const across = <div aria-hidden="true" class="page-band relative left-1/2 z-1 w-screen -translate-x-1/2">{band}</div>;
  return (
    <div>
      {across}
      <div class="page-stage">{children}</div>
      {across}
    </div>
  );
}

export type PartsProps = {
  page: PageRow;
  content: PageContent;
  media: PageMedia;
  /** What others wrote on the card, and the sender's own voice. */
  notes: WishRow[];
  voiceKey: string | null;
  viewer: Viewer;
  calendarBase?: string | undefined;
  now: string;
  m: PublicMessages;
  locale: string;
  /** Only the long page may reach across the whole screen. */
  isWide: boolean;
};

function Part({ name, page, content, media, notes, voiceKey, viewer, calendarBase, now, m, locale, isWide }: PartsProps & { name: PagePart }) {
  const { details } = page;
  switch (name) {
    case "opening":
      return <TextBlock text={page.openingText} />;
    case "message":
      return <TextBlock text={page.message} emphasis />;
    case "quote":
      return <QuoteBlock details={details} />;
    case "people":
      return <PeopleBlock people={content.people} photos={new Map(media.photos.flatMap((photo) => (photo.personId === null ? [] : [[photo.personId, photo.storageKey] as const])))} layout={contentOf(page.occasion).peoplePhotos} m={m} />;
    case "facts":
      return <FactsBlock details={details} m={m} locale={locale} />;
    case "years":
      return <YearsBlock details={details} m={m} />;
    case "purpose":
      return <PassageBlock title={m.details.purpose} text={details.purpose} />;
    case "prayer":
      return <PassageBlock title={m.details.prayer} text={details.prayer} />;
    case "countdown": {
      const target = nextEventInstant(content.events, now);
      return target && <Countdown target={target} labels={{ title: m.countdown, days: m.days, hours: m.hours, minutes: m.minutes, seconds: m.seconds }} />;
    }
    case "events":
      return (
        <Stage isWide={isWide}>
          <EventsBlock events={content.events} calendarBase={calendarBase} viewer={viewer} m={m} locale={locale} />
        </Stage>
      );
    case "agenda":
      return <LinesBlock title={m.details.agenda} text={details.agenda} ordered />;
    case "bring":
      return <LinesBlock title={m.details.bring} text={details.bring} />;
    case "contact":
      return <ContactBlock details={details} m={m} />;
    case "stories":
      return <StoriesBlock stories={content.stories} m={m} locale={locale} />;
    case "gallery":
      return <GalleryBlock layout={page.galleryLayout} photos={media.photos.flatMap((photo) => (photo.kind === "gallery" ? [photo.storageKey] : []))} m={m} isWide={isWide} />;
    case "video":
      return <VideoBlock youtubeId={page.youtubeId} file={media.video} cover={media.photos.find((photo) => photo.kind === "cover")?.storageKey} m={m} />;
    case "voice":
      return <VoiceBlock voiceKey={voiceKey} m={m} />;
    case "notes":
      return <NotesBlock notes={notes} m={m} />;
    case "giftIdeas":
      return <LinesBlock title={m.details.giftIdeas} text={details.giftIdeas} />;
    case "gifts":
      return <GiftsBlock gifts={content.gifts} m={m} />;
    case "occasionLine":
      return <BigLine text={occasionLine(details, m)} />;
    case "apology":
      return <PassageBlock title={m.details.apology} text={details.apology} />;
    case "hopes":
      return <PassageBlock title={m.details.hopes} text={details.hopes} />;
    case "highlights":
      return <LinesBlock title={m.details.highlights} text={details.highlights} />;
    case "reason":
      return <PassageBlock title={m.details.reason} text={details.reason} />;
  }
}

const filled = (...values: (string | undefined)[]) => values.some((value) => value?.trim());

/** Whether a part has anything to show, so no format leaves an empty page or slide. */
function hasPart(name: PagePart, { page, content, media, notes, voiceKey, now }: PartsProps): boolean {
  const { details, openingText, message } = page;
  switch (name) {
    case "opening":
      return Boolean(openingText.trim());
    case "message":
      return Boolean(message.trim());
    case "people":
    case "events":
    case "stories":
    case "gifts":
      return content[name].length > 0;
    case "gallery":
      return media.photos.some((photo) => photo.kind === "gallery");
    case "voice":
      return voiceKey !== null;
    case "notes":
      return notes.length > 0;
    case "video":
      return page.youtubeId !== null || media.video !== null;
    case "countdown":
      return nextEventInstant(content.events, now) !== null;
    case "facts":
      return hasFacts(details);
    case "contact":
      return Boolean(filled(details.contactName, details.contactPhone));
    case "occasionLine":
      return Boolean(filled(details.zodiac, details.achievement, details.turning));
    default:
      return Boolean(filled(details[name]));
  }
}

export type ShownPart = { name: PagePart; node: Child };

/** The filled-in parts of a page, in the order its occasion gives them. */
export const shownParts = (props: PartsProps): ShownPart[] =>
  contentOf(props.page.occasion)
    .parts.filter((name) => !props.page.hiddenParts.includes(name) && hasPart(name, props))
    .map((name) => ({ name, node: <Part name={name} {...props} /> }));
