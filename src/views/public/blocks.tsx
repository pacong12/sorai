import type { Child } from "hono/jsx";
import { formatEventTime } from "../../domain/datetime";
import type { EventRow, GiftRow, PersonRow, StoryRow } from "../../modules/pages/page-content.repository";
import type { WishRow } from "../../modules/responses/responses.repository";
import { Button, Card, CopyButton, Field, Form, HiddenField, LinkButton, RadioGroup, TextArea, type Option } from "../ui";
import type { PublicMessages } from "../../i18n/public-messages";
import type { Viewer } from "./page-view";

function Block({ title, children }: { title: string; children: Child }) {
  return (
    <section data-reveal class="flex flex-col gap-4">
      <h2 class="text-center text-2xl font-semibold text-primary">{title}</h2>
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

export function PeopleBlock({ people, photos, m }: { people: PersonRow[]; photos: ReadonlyMap<number, string>; m: PublicMessages }) {
  if (people.length === 0) return null;
  return (
    <div data-reveal class="flex flex-col gap-8 text-center">
      {people.map((person) => (
        <div class="flex flex-col items-center">
          {photos.has(person.id) && (
            <img src={`/media/${photos.get(person.id)}`} alt={person.fullName} class="mb-3 size-32 rounded-full object-cover" loading="lazy" />
          )}
          <p class="text-2xl font-semibold [overflow-wrap:anywhere]">{person.fullName}</p>
          {person.age !== null && <p class="opacity-70">{m.age(person.age)}</p>}
          {person.parentsText && <p class="mt-1 text-sm opacity-70 [overflow-wrap:anywhere]">{person.parentsText}</p>}
        </div>
      ))}
    </div>
  );
}

export function EventsBlock({ events, calendarBase, m, locale }: { events: EventRow[]; calendarBase?: string | undefined; m: PublicMessages; locale: string }) {
  if (events.length === 0) return null;
  return (
    <Block title={m.events}>
      {events.map((event) => (
        <Card>
          <h3 class="text-lg font-semibold">{event.title}</h3>
          <p>{formatEventTime(event.startsAt, event.timezone, event.endsAt, { locale, untilFinished: m.untilFinished })}</p>
          <p class="font-medium [overflow-wrap:anywhere]">{event.venueName}</p>
          <p class="text-sm whitespace-pre-line opacity-70 [overflow-wrap:anywhere]">{event.address}</p>
          {event.dressCode && <p class="text-sm">{m.dressCode(event.dressCode)}</p>}
          <div class="flex flex-wrap gap-2">
            {event.mapsUrl && (
              <LinkButton href={event.mapsUrl} variant="secondary" external>
                {m.openMap}
              </LinkButton>
            )}
            {calendarBase && (
              <LinkButton href={`${calendarBase}/${event.id}`} variant="secondary">
                {m.addToCalendar}
              </LinkButton>
            )}
          </div>
        </Card>
      ))}
    </Block>
  );
}

export function StoriesBlock({ stories, m }: { stories: StoryRow[]; m: PublicMessages }) {
  if (stories.length === 0) return null;
  return (
    <Block title={m.stories}>
      <ul class="timeline timeline-vertical timeline-compact">
        {stories.map((story) => (
          <li>
            <div class="timeline-middle size-3 rounded-full bg-primary"></div>
            <div class="timeline-end mb-6">
              {story.happenedOn && <time class="text-sm opacity-60">{story.happenedOn}</time>}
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

export function GiftsBlock({ gifts, m }: { gifts: GiftRow[]; m: PublicMessages }) {
  if (gifts.length === 0) return null;
  return (
    <Block title={m.gifts}>
      {gifts.map((gift) => (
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

export function RsvpBlock({ action, viewer, m }: { action: string; viewer: Viewer; m: PublicMessages }) {
  const attendance: Option[] = [
    ["yes", m.attending],
    ["no", m.notAttending],
    ["maybe", m.unsure],
  ];
  return (
    <Block title={m.rsvp}>
      <Card>
        <Form action={action}>
          {viewer.recipientCode ? <HiddenField name="to" value={viewer.recipientCode} /> : <Field label={m.name} name="name" required maxLength={80} />}
          <RadioGroup legend={m.attendance} name="attendance" options={attendance} />
          <Field label={m.guests} name="pax" type="number" min={1} max={viewer.paxQuota} value={1} />
          <Button>{m.send}</Button>
        </Form>
      </Card>
    </Block>
  );
}

export function WishesBlock({ action, wishes, viewer, open, m }: { action: string; wishes: WishRow[]; viewer: Viewer; open: boolean; m: PublicMessages }) {
  return (
    <Block title={m.wishes}>
      {open && (
        <Card>
          <Form action={action}>
            {viewer.recipientCode && <HiddenField name="to" value={viewer.recipientCode} />}
            <Field label={m.name} name="name" value={viewer.recipientName} required maxLength={80} />
            <TextArea label={m.wish} name="message" required maxLength={500} rows={3} />
            <Button>{m.sendWish}</Button>
          </Form>
        </Card>
      )}
      <ul class="flex flex-col gap-3">
        {wishes.map((wish) => (
          <li class="rounded-box bg-base-200 p-4">
            <p class="font-semibold [overflow-wrap:anywhere]">{wish.name}</p>
            <p class="whitespace-pre-line [overflow-wrap:anywhere]">{wish.message}</p>
          </li>
        ))}
      </ul>
    </Block>
  );
}
