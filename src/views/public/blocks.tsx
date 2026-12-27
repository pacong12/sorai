import { type Child, createContext, useContext } from "hono/jsx";
import { formatDate, formatEventTime } from "../../domain/datetime";
import type { EventRow, GiftRow, PersonRow, StoryRow } from "../../modules/pages/page-content.repository";
import type { WishRow } from "../../modules/responses/responses.repository";
import { Button, Card, CopyButton, Field, Form, HiddenField, LinkButton, RadioGroup, TextArea, type Option } from "../ui";
import { mapPoint } from "../../domain/map-point";
import { STICKER_NAMES, stickerPicture, STICKERS } from "../../domain/stickers";
import type { PublicMessages } from "../../i18n/public-messages";
import { bodyOf, type Dress, FramedPhoto } from "../scenes/body";
import type { CoverPhoto } from "../../domain/occasion-content";
import type { PageTheme } from "../../domain/themes";
import { VoiceField, VoicePlayer } from "./voice";
import type { Viewer } from "./page-view";
import { photoUrl } from "../../lib/photo-url";

/** The theme draws its ornament above it; PublicPageView provides which. */
export const ThemeContext = createContext<Dress>("roses");

export function PageHeading({ children }: { children: Child }) {
  const ornament = bodyOf(useContext(ThemeContext))?.heading;
  return (
    <div class="flex flex-col items-center gap-2">
      {ornament && <span aria-hidden="true">{ornament}</span>}
      <h2 class="page-heading text-center text-2xl font-semibold text-primary">{children}</h2>
    </div>
  );
}

/** `id` lets the menu at the bottom of the page jump here. */
export function Block({ id, title, children }: { id?: string; title: string; children: Child }) {
  return (
    <section id={id} data-reveal {...(id === "events" ? { "data-page-events": true } : {})} class="flex flex-col gap-4">
      <PageHeading>{title}</PageHeading>
      {children}
    </section>
  );
}

export function TextBlock({ text, emphasis = false }: { text: string; emphasis?: boolean }) {
  if (!text.trim()) return null;
  return (
    <p data-reveal class={`text-center whitespace-pre-line [overflow-wrap:anywhere] ${emphasis ? "text-lg" : "opacity-80"}`}>
      {text}
    </p>
  );
}

type PeoplePhotos = "pair" | "overlap" | "single" | "none";

const PEOPLE_LAYOUT: Record<PeoplePhotos, { list: string; /** The plain shape, the theme's own frame and its size. */ photo: string; shape: CoverPhoto["frame"]; size: string }> = {
  pair: { list: "grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] items-start gap-6", photo: "h-44 w-32 rounded-t-full", shape: "arch", size: "[--photo:8.5rem]" },
  overlap: { list: "flex flex-wrap items-start justify-center gap-6", photo: "", shape: "circle", size: "[--photo:10.5rem]" },
  single: { list: "flex flex-col gap-8", photo: "size-52 rounded-full ring-4 ring-secondary ring-offset-4 ring-offset-base-100", shape: "portrait", size: "[--photo:12rem]" },
  none: { list: "flex flex-col gap-8", photo: "size-28 rounded-full", shape: "circle", size: "[--photo:8.5rem]" },
};

type PeopleBlockProps = { people: PersonRow[]; photos: ReadonlyMap<number, string>; layout: PeoplePhotos; m: PublicMessages };

export function PeopleBlock({ people, photos, layout, m }: PeopleBlockProps) {
  if (people.length === 0) return null;
  const theme = useContext(ThemeContext);
  const { list, photo, shape, size } = PEOPLE_LAYOUT[layout];
  const framed = (person: PersonRow, plain: string) => <FramedPhoto theme={theme} shape={shape} src={photoUrl(photos.get(person.id) ?? "")} alt={person.fullName} size={size} plain={plain} lazy />;
  const joined = layout === "overlap" ? people.filter((person) => photos.has(person.id)) : [];
  return (
    <div data-reveal class="flex flex-col gap-6 text-center">
      {joined.length > 0 && (
        <div class="flex justify-center -space-x-6 rtl:space-x-reverse">
          {joined.map((person) => framed(person, "size-36 rounded-full ring-4 ring-base-100"))}
        </div>
      )}
      <div class={list}>
        {people.map((person) => (
          <div class="flex flex-col items-center">
            {photo && photos.has(person.id) && <div class="mb-4">{framed(person, photo)}</div>}
            <p class="text-2xl font-semibold [overflow-wrap:anywhere]">{person.fullName}</p>
            {person.age !== null && <p class="opacity-70">{m.age(person.age)}</p>}
            {person.parentsText && <p class="mt-1 text-sm opacity-70 [overflow-wrap:anywhere]">{person.parentsText}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A private event only opens with the code of a guest invited to it. */
export const calendarLink = (base: string, event: EventRow, viewer: Viewer) => `${base}/${event.id}${event.isPrivate && viewer.recipientCode ? `?to=${viewer.recipientCode}` : ""}`;

/** The owner's own link, or a search for the pin or the address. */
export const mapLink = ({ mapsUrl, latitude, longitude, venueName, address }: EventRow) => mapsUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(latitude === null || longitude === null ? `${venueName}, ${address}` : `${latitude},${longitude}`)}`;

export function EventsBlock({ events, calendarBase, viewer, m, locale }: { events: EventRow[]; calendarBase?: string | undefined; viewer: Viewer; m: PublicMessages; locale: string }) {
  if (events.length === 0) return null;
  return (
    <Block id="events" title={m.events}>
      {events.map((event) => (
        <Card>
          <h3 class="text-lg font-semibold">{event.title}</h3>
          <p>{formatEventTime(event.startsAt, event.timezone, event.endsAt, { locale, untilFinished: m.untilFinished })}</p>
          <p class="font-medium [overflow-wrap:anywhere]">{event.venueName}</p>
          <p class="text-sm whitespace-pre-line opacity-70 [overflow-wrap:anywhere]">{event.address}</p>
          {event.dressCode && <p class="text-sm">{m.dressCode(event.dressCode)}</p>}
          {event.note && <p class="text-sm whitespace-pre-line [overflow-wrap:anywhere]">{event.note}</p>}
          <VenueMap event={event} m={m} />
          <div class="flex flex-wrap gap-2">
            {event.mapsUrl && (
              <LinkButton href={event.mapsUrl} variant="secondary" external>
                {m.openMap}
              </LinkButton>
            )}
            {calendarBase && (
              <LinkButton href={calendarLink(calendarBase, event, viewer)} variant="secondary">
                {m.addToCalendar}
              </LinkButton>
            )}
          </div>
        </Card>
      ))}
    </Block>
  );
}

export function StoriesBlock({ stories, m, locale }: { stories: StoryRow[]; m: PublicMessages; locale: string }) {
  if (stories.length === 0) return null;
  return (
    <Block title={m.stories}>
      <ul class="timeline timeline-vertical timeline-compact">
        {stories.map((story) => (
          <li>
            <div class="timeline-middle size-3 rounded-full bg-primary"></div>
            <div class="timeline-end mb-6">
              {story.happenedOn && <time class="text-sm opacity-60">{formatDate(story.happenedOn, locale) ?? story.happenedOn}</time>}
              <p class="font-semibold">{story.title}</p>
              <p class="whitespace-pre-line opacity-80 [overflow-wrap:anywhere]">{story.body}</p>
            </div>
            <hr />
          </li>
        ))}
      </ul>
    </Block>
  );
}

/** The host name is shown so guests know which site the button opens. */
function GiftLink({ gift, m }: { gift: GiftRow; m: PublicMessages }) {
  return (
    <Card>
      <p class="text-lg font-semibold [overflow-wrap:anywhere]">{gift.provider}</p>
      <p class="text-sm opacity-70 [overflow-wrap:anywhere]">
        <bdi dir="ltr">{new URL(gift.accountNumber).hostname}</bdi>
      </p>
      <div>
        <LinkButton href={gift.accountNumber} variant="secondary" external>
          {m.openGiftLink}
        </LinkButton>
      </div>
    </Card>
  );
}

export function GiftsBlock({ gifts, m }: { gifts: GiftRow[]; m: PublicMessages }) {
  if (gifts.length === 0) return null;
  return (
    <Block id="gifts" title={m.gifts}>
      {gifts.map((gift) => gift.kind === "link" ? <GiftLink gift={gift} m={m} /> : (
        <Card>
          <p class="text-sm opacity-70">{gift.provider}</p>
          <p class="text-lg font-semibold tabular-nums [overflow-wrap:anywhere]">{gift.accountNumber}</p>
          <p class="text-sm">{m.accountHolder(gift.holderName)}</p>
          <div>
            <CopyButton value={gift.accountNumber} label={m.copy} copiedLabel={m.copied} />
          </div>
        </Card>
      ))}
    </Block>
  );
}

type RsvpBlockProps = { action: string; viewer: Viewer; open: boolean; deadline: string | null; askFoodNote: boolean; m: PublicMessages; locale: string };

export function RsvpBlock({ action, viewer, open, deadline, askFoodNote, m, locale }: RsvpBlockProps) {
  const attendance: Option[] = [
    ["yes", m.attending],
    ["no", m.notAttending],
    ["maybe", m.unsure],
  ];
  const day = deadline ? formatDate(deadline, locale) : null;
  if (!open) {
    return (
      <Block id="rsvp" title={m.rsvp}>
        <p class="text-center opacity-80">{day ? m.rsvpClosedOn(day) : m.rsvp_closed}</p>
      </Block>
    );
  }
  return (
    <Block id="rsvp" title={m.rsvp}>
      {day && <p class="text-center opacity-80">{m.rsvpBefore(day)}</p>}
      <Card>
        <Form action={action}>
          {viewer.recipientCode ? <HiddenField name="to" value={viewer.recipientCode} /> : <Field label={m.name} name="name" required maxLength={80} />}
          <RadioGroup legend={m.attendance} name="attendance" options={attendance} />
          <Field label={m.guests} name="pax" type="number" min={1} max={viewer.paxQuota} value={1} />
          {askFoodNote && <TextArea label={m.foodNote} name="foodNote" maxLength={200} rows={2} placeholder={m.foodNoteExample} />}
          <Button>{m.send}</Button>
        </Form>
      </Card>
    </Block>
  );
}

/** T-076: one picture beside the words, or none. */
function StickerChoice({ m }: { m: PublicMessages }) {
  const choice = "grid size-12 cursor-pointer place-items-center rounded-field border border-transparent has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:outline-2 has-focus-visible:outline-primary";
  return (
    <fieldset class="flex flex-col gap-1">
      <legend class="mb-1 text-sm">{m.sticker}</legend>
      <div class="flex flex-wrap gap-1">
        <label class={`${choice} text-xl`}>
          <input type="radio" name="sticker" value="" checked class="sr-only" aria-label={m.noSticker} />
          <span aria-hidden="true">✕</span>
        </label>
        {STICKER_NAMES.map((name) => (
          <label class={choice}>
            <input type="radio" name="sticker" value={name} class="sr-only" aria-label={STICKERS[name]} />
            <img src={stickerPicture(name)} alt="" width={36} height={36} loading="lazy" class="size-9" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** T-079: a button that turns into the map. */
export function VenueMap({ event, m }: { event: EventRow; m: PublicMessages }) {
  const point = mapPoint(event.latitude, event.longitude);
  if (!point) return null;
  const { latitude, longitude } = point;
  return (
    <a href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`} target="_blank" rel="noopener noreferrer" data-map={`${latitude},${longitude}`} data-map-label={event.venueName} class="btn btn-secondary btn-outline w-full">
      {m.showMap}
    </a>
  );
}

type WishFormProps = { action: string; viewer: Viewer; label: string; submit: string; m: PublicMessages };

export function WishForm({ action, viewer, label, submit, m }: WishFormProps) {
  return (
    <Card>
      <Form action={action} hasFile>
        {viewer.recipientCode && <HiddenField name="to" value={viewer.recipientCode} />}
        <Field label={m.name} name="name" value={viewer.recipientName} required maxLength={80} />
        <TextArea label={label} name="message" required maxLength={500} rows={3} />
        <VoiceField m={m} />
        <StickerChoice m={m} />
        <Button>{submit}</Button>
      </Form>
    </Card>
  );
}

/** The answer to a greeting card. It reaches the sender only. */
export function ReplyBlock({ action, viewer, m }: { action: string; viewer: Viewer; m: PublicMessages }) {
  return (
    <Block id="wishes" title={m.reply}>
      <WishForm action={action} viewer={viewer} label={m.replyText} submit={m.sendReply} m={m} />
    </Block>
  );
}

function Wishes({ wishes, m }: { wishes: WishRow[]; m: PublicMessages }) {
  return (
    <ul class="flex flex-col gap-3">
      {wishes.map((wish) => (
        <li class="rounded-box bg-base-200 p-4">
          {wish.sticker && <img src={stickerPicture(wish.sticker)} alt={STICKERS[wish.sticker]} width={56} height={56} loading="lazy" class="float-end ms-3 size-14" />}
          <p class="font-semibold [overflow-wrap:anywhere]">{wish.name}</p>
          {wish.message && <p class="whitespace-pre-line [overflow-wrap:anywhere]">{wish.message}</p>}
          {wish.voiceKey && (
            <div class="clear-both pt-3">
              <VoicePlayer voiceKey={wish.voiceKey} label={`${m.voice}: ${wish.name}`} m={m} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** T-094: everyone who signed the card. */
export function NotesBlock({ notes, m }: { notes: WishRow[]; m: PublicMessages }) {
  return (
    <Block id="notes" title={m.notes}>
      <Wishes wishes={notes} m={m} />
    </Block>
  );
}

export function WishesBlock({ action, wishes, viewer, open, m }: { action: string; wishes: WishRow[]; viewer: Viewer; open: boolean; m: PublicMessages }) {
  return (
    <Block id="wishes" title={m.wishes}>
      {open && <WishForm action={action} viewer={viewer} label={m.wish} submit={m.sendWish} m={m} />}
      <Wishes wishes={wishes} m={m} />
    </Block>
  );
}
