import { brand } from "../../config/brand";
import { eventInstant } from "../../domain/datetime";
import { occasionSpec } from "../../domain/occasions";
import type { EventRow } from "../../modules/pages/page-content.repository";
import type { PageContent } from "../../modules/pages/page-content.repository";
import type { PageRow } from "../../modules/pages/pages.repository";
import type { WishRow } from "../../modules/responses/responses.repository";
import { Document, type ThemeName } from "../layout";
import { Countdown, Flash } from "../ui";
import { EventsBlock, GiftsBlock, PeopleBlock, RsvpBlock, StoriesBlock, TextBlock, WishesBlock } from "./blocks";

const THEMES: Record<string, ThemeName> = { wedding: "wedding", birthday: "birthday", eid_fitr: "eid" };

export type Viewer = { recipientName: string | null; recipientCode: string | null; paxQuota: number };

type PublicPageProps = {
  page: PageRow;
  content: PageContent;
  wishes: WishRow[];
  viewer: Viewer;
  acceptsResponses: boolean;
  showWatermark: boolean;
  formAction: string;
  now: string;
  calendarBase?: string | undefined;
  flash?: string | undefined;
};

/** ISO instant of the first event that has not started yet. */
function nextEventInstant(events: EventRow[], now: string): string | null {
  const nowMs = Date.parse(now);
  const upcoming = events
    .map((event) => eventInstant(event.startsAt, event.timezone))
    .filter((instant): instant is Date => instant !== null && instant.getTime() > nowMs)
    .sort((a, b) => a.getTime() - b.getTime());
  return upcoming[0]?.toISOString() ?? null;
}

function Cover({ page, viewer, greeting }: { page: PageRow; viewer: Viewer; greeting: string }) {
  const names = page.kind === "card" ? page.senderName : page.title;
  return (
    <header class="hero min-h-[70dvh] bg-base-200">
      <div data-cover class="hero-content flex-col gap-6 text-center">
        {viewer.recipientName && (
          <div>
            <p class="text-sm opacity-70">{greeting}</p>
            <p class="text-xl font-semibold [overflow-wrap:anywhere]">{viewer.recipientName}</p>
          </div>
        )}
        <h1 class="text-4xl font-semibold text-balance text-primary [overflow-wrap:anywhere]">{page.title || names}</h1>
        {page.kind === "card" && page.senderName && <p class="opacity-80">dari {page.senderName}</p>}
      </div>
    </header>
  );
}

export function PublicPageView(props: PublicPageProps) {
  const { page, content, wishes, viewer, acceptsResponses, showWatermark, formAction, now, calendarBase, flash } = props;
  const spec = occasionSpec(page.occasion);
  const isInvitation = page.kind === "invitation";
  const countdownTarget = isInvitation ? nextEventInstant(content.events, now) : null;
  return (
    <Document title={page.title || brand.name} theme={THEMES[page.occasion] ?? "brand"} noindex>
      <main class="bg-base-100">
        <Cover page={page} viewer={viewer} greeting={spec?.greeting ?? "Untuk"} />
        <div class="mx-auto flex max-w-xl flex-col gap-12 px-5 py-12">
          {flash && <Flash code={flash} />}
          <TextBlock text={page.openingText} />
          {page.kind === "card" && <TextBlock text={page.message} emphasis />}
          {isInvitation && <PeopleBlock people={content.people} />}
          {countdownTarget && <Countdown target={countdownTarget} label="Hitung mundur" />}
          {isInvitation && <EventsBlock events={content.events} calendarBase={calendarBase} />}
          {isInvitation && <StoriesBlock stories={content.stories} />}
          <GiftsBlock gifts={content.gifts} />
          {isInvitation && acceptsResponses && <RsvpBlock action={`${formAction}/rsvp`} viewer={viewer} />}
          {page.allowWishes && <WishesBlock action={`${formAction}/wishes`} wishes={wishes} viewer={viewer} open={acceptsResponses} />}
          <TextBlock text={page.closingText} />
        </div>
        {showWatermark && <footer class="pb-8 text-center text-xs opacity-60">{brand.watermark}</footer>}
      </main>
    </Document>
  );
}
