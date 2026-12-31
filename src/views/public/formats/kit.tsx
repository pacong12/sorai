import type { Child } from "hono/jsx";
import { dayParts, formatEventTime } from "../../../domain/datetime";
import type { ButtonAction, CardDesign, Names } from "../../../domain/design/model";
import type { PagePart } from "../../../domain/occasion-content";
import type { PageTheme } from "../../../domain/themes";
import type { PublicMessages } from "../../../i18n/public-messages";
import type { EventRow, NumberRow } from "../../../modules/pages/page-content.repository";
import type { PageRow } from "../../../modules/pages/pages.repository";
import { bodyOf } from "../../scenes/body";
import { LinkButton } from "../../ui";
import { VenueMap } from "../blocks";
import type { ShownPart } from "../page-parts";
import type { Viewer } from "../page-view";
import type { CoverProps } from "../scene-cover";

/** What every format gets; each decides only where it goes and how a guest reaches it. */
export type FormatProps = {
  theme: PageTheme;
  page: PageRow;
  cover: CoverProps;
  viewer: Viewer;
  m: PublicMessages;
  locale: string;
  events: EventRow[];
  /** T-118: only for a year in review. */
  numbers: NumberRow[];
  /** The people on the page, for a format that gives each a place of their own. */
  people: { name: string; parents: string | null; age: number | null; photo: string | undefined }[];
  /** Shown parts in the occasion's order. */
  parts: ShownPart[];
  galleryKeys: string[];
  calendarHref: ((event: EventRow) => string) | undefined;
  checkinQr: string | undefined;
  /** The check-in code, RSVP, wishes and closing words, in this order. */
  replies: { id: string; node: Child }[];
  /** Set right after a guest answered: a format that opens starts open, so the answer is not hidden again. */
  flash: Child | null;
  /** What the guest just sent, to bring them back to it. */
  answered: "rsvp" | "wishes" | undefined;
  music: Child | null;
  watermark: Child | null;
  now: string;
  /** T-103: only for a card its owner drew. */
  drawing: CardDesign | undefined;
  /** What the drawing says to this guest, and where its buttons lead. A button without a place to go is left out. */
  names: Names;
  /** Photos of the people themselves, which only the page has and a drawing does not. */
  hasPeoplePhotos: boolean;
  links: ButtonLinks;
};
export type ButtonLinks = Partial<Record<ButtonAction, string>>;

export function Greeting({ viewer, greeting, class: extra = "" }: Pick<CoverProps, "viewer" | "greeting"> & { class?: string }) {
  if (!viewer.recipientName) return null;
  return (
    <div class={extra}>
      {greeting.before && <p class="text-sm opacity-80">{greeting.before}</p>}
      <p class="text-lg font-semibold [overflow-wrap:anywhere]">
        {viewer.recipientName}
        {greeting.after && <span class="text-base font-normal opacity-80"> {greeting.after}</span>}
      </p>
    </div>
  );
}

/** Letters in the longest word, so a very large title can shrink before it has to break one. Scripts written without spaces may break anywhere. */
export const longestWord = (text: string) =>
  Math.max(1, ...text.split(/[\s\-\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]+/u).map((word) => [...word.replace(/\p{M}/gu, "")].length));

/** Pages allow no inline styles, so src/formats.css knows these steps by attribute. Shorter words fit at full size. */
export const LONGEST_STEPS = [8, 10, 12, 14, 17, 20] as const;
const longestStep = (title: string) => {
  const letters = longestWord(title);
  return letters < 6 ? undefined : (LONGEST_STEPS.find((step) => letters <= step) ?? LONGEST_STEPS.at(-1));
};

/** The title, and for a card who it is from. */
export function Title({ cover: { page, from }, class: size }: { cover: CoverProps; class: string }) {
  const title = page.title || page.senderName;
  return (
    <>
      <h1 class={`font-card leading-tight text-balance [overflow-wrap:anywhere] ${size}`} data-longest={longestStep(title)}>{title}</h1>
      {page.kind === "card" && page.senderName && <p class="opacity-80">{from}</p>}
    </>
  );
}

/** The day set large, for formats whose first screen has to say when. */
export function BigDay({ events, locale }: { events: EventRow[]; locale: string }) {
  const first = events.reduce<EventRow | undefined>((earliest, event) => (!earliest || event.startsAt < earliest.startsAt ? event : earliest), undefined);
  const day = first && dayParts(first.startsAt, locale);
  if (!day) return null;
  return (
    <p class="big-day flex items-center gap-3 text-start">
      <span class="font-card text-7xl leading-none tabular-nums">{day.day}</span>
      <span class="flex flex-col text-lg leading-snug">
        <span>{day.weekday}</span>
        <span class="font-semibold">
          {day.month} {day.year}
        </span>
      </span>
    </p>
  );
}

/** Time, place and buttons without a box of their own, to print on a sheet, poster or ticket. */
export function EventLines({ events, m, locale, calendarHref }: Pick<FormatProps, "events" | "m" | "locale" | "calendarHref">) {
  return (
    <ul class="flex flex-col divide-y divide-current/20">
      {events.map((event) => (
        <li class="flex flex-col gap-1 py-4 first:pt-0 last:pb-0">
          <p class="text-lg font-semibold [overflow-wrap:anywhere]">{event.title}</p>
          <p>{formatEventTime(event.startsAt, event.timezone, event.endsAt, { locale, untilFinished: m.untilFinished })}</p>
          <p class="font-medium [overflow-wrap:anywhere]">{event.venueName}</p>
          <p class="text-sm whitespace-pre-line opacity-80 [overflow-wrap:anywhere]">{event.address}</p>
          {event.dressCode && <p class="text-sm">{m.dressCode(event.dressCode)}</p>}
          {event.note && <p class="text-sm whitespace-pre-line [overflow-wrap:anywhere]">{event.note}</p>}
          <VenueMap event={event} m={m} />
          <div class="mt-2 flex flex-wrap gap-2 empty:hidden">
            {event.mapsUrl && (
              <LinkButton href={event.mapsUrl} variant="secondary" external>
                {m.openMap}
              </LinkButton>
            )}
            {calendarHref && (
              <LinkButton href={calendarHref(event)} variant="secondary">
                {m.addToCalendar}
              </LinkButton>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export const without = (parts: ShownPart[], ...names: PagePart[]) => parts.filter(({ name }) => !names.includes(name));

/** What comes after the sheet, poster or ticket itself. */
export function Replies({ replies, music, watermark, theme, before, isPlain = false }: Pick<FormatProps, "replies" | "music" | "watermark" | "theme"> & { before?: Child; /** Without the drawing the theme ends with. */ isPlain?: boolean }) {
  const ending = isPlain ? undefined : bodyOf(theme)?.ending;
  return (
    <>
      <div class="page-body mx-auto flex w-full max-w-xl flex-col gap-12 px-5 py-12">
        {music}
        {before}
        {replies.map(({ node }) => node)}
      </div>
      {ending && <div aria-hidden="true" data-reveal>{ending}</div>}
      {watermark}
    </>
  );
}

/** Too short to fill a slide or a book page alone, so they join the part that follows. */
const SHORT_PARTS: readonly PagePart[] = ["opening", "occasionLine", "years", "purpose", "apology", "countdown"];

/** Parts as slides or book pages. The gallery is left out: its photos have pages of their own. */
export function pagesOf(parts: ShownPart[]): ShownPart[][] {
  const pages: ShownPart[][] = [];
  let open = false;
  for (const part of without(parts, "gallery")) {
    const last = pages.at(-1);
    if (last && open) last.push(part);
    else pages.push([part]);
    open = SHORT_PARTS.includes(part.name);
  }
  const [tail, before] = [pages.at(-1), pages.at(-2)];
  if (open && tail && before) {
    pages.pop();
    before.push(...tail);
  }
  return pages;
}

/** Where the photo pages go: after the page that held the part before the gallery. */
export function withPhotoPages<T>(parts: ShownPart[], pages: ShownPart[][], render: (page: ShownPart[]) => T, photos: T[]): T[] {
  const at = parts.findIndex(({ name }) => name === "gallery");
  const before = at > 0 ? parts[at - 1] : undefined;
  const index = before ? pages.findIndex((page) => page.includes(before)) + 1 : 0;
  return [...pages.slice(0, index).map(render), ...photos, ...pages.slice(index).map(render)];
}
