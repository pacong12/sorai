import { brand } from "../../config/brand";
import { eventInstant } from "../../domain/datetime";
import { occasionSpec } from "../../domain/occasions";
import type { PageMedia } from "../../modules/media/media.repository";
import type { EventRow } from "../../modules/pages/page-content.repository";
import type { PageContent } from "../../modules/pages/page-content.repository";
import type { PageRow } from "../../modules/pages/pages.repository";
import type { WishRow } from "../../modules/responses/responses.repository";
import { DEFAULT_LOCALE, isLocale } from "../../i18n/locales";
import { publicFlash, publicMessages } from "../../i18n/public-messages";
import { Document } from "../layout";
import { Countdown, Flash } from "../ui";
import { EventsBlock, GiftsBlock, PeopleBlock, RsvpBlock, StoriesBlock, TextBlock, WishesBlock } from "./blocks";
import { isSceneTheme, type PageTheme, type SceneTheme } from "../../domain/themes";
import { SCENE_LOOKS, SceneHangings, SceneStage } from "../scenes";
import { GalleryBlock, MusicBlock, CheckinQrBlock } from "./media-blocks";

export type Viewer = { recipientName: string | null; recipientCode: string | null; paxQuota: number };

type PublicPageProps = {
  page: PageRow;
  theme: PageTheme;
  content: PageContent;
  media: PageMedia;
  wishes: WishRow[];
  viewer: Viewer;
  acceptsResponses: boolean;
  showWatermark: boolean;
  formAction: string;
  now: string;
  calendarBase?: string | undefined;
  checkinQr?: string | undefined;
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

type CoverProps = { page: PageRow; viewer: Viewer; greeting: { before: string; after: string }; from: string; photoKey: string | undefined };

function CoverText({ page, viewer, greeting, from, title }: Omit<CoverProps, "photoKey"> & { title: string }) {
  const names = page.kind === "card" ? page.senderName : page.title;
  return (
    <>
      {viewer.recipientName && (
        <div>
          {greeting.before && <p class="text-sm opacity-80">{greeting.before}</p>}
          <p class="text-xl font-semibold [overflow-wrap:anywhere]">
            {viewer.recipientName}
            {greeting.after && <span class="text-base font-normal opacity-80"> {greeting.after}</span>}
          </p>
        </div>
      )}
      <h1 class={`text-balance [overflow-wrap:anywhere] ${title}`}>{page.title || names}</h1>
      {page.kind === "card" && page.senderName && <p class="opacity-80">{from}</p>}
    </>
  );
}

function Cover({ photoKey, ...text }: CoverProps) {
  return (
    <header class="hero relative min-h-[70dvh] overflow-hidden bg-base-200">
      {photoKey && (
        <>
          <img src={`/media/${photoKey}`} alt="" class="absolute inset-0 size-full object-cover" />
          <div class="absolute inset-0 bg-base-100/70" />
        </>
      )}
      <div data-cover class="hero-content relative flex-col gap-6 text-center">
        <CoverText {...text} title="text-4xl font-semibold text-primary" />
      </div>
    </header>
  );
}

/** Country templates: the text on the sky, the scene standing below it. A cover photo hangs in an arch above the title. */
function SceneCover({ theme, photoKey, ...text }: CoverProps & { theme: SceneTheme }) {
  const { cover, title } = SCENE_LOOKS[theme];
  return (
    <header class={`relative flex min-h-svh flex-col overflow-hidden ${cover}`}>
      <SceneHangings theme={theme} />
      <div data-cover class="relative mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-4 px-6 pt-28 pb-6 text-center">
        {photoKey && <img src={`/media/${photoKey}`} alt="" class="h-36 w-28 rounded-t-full object-cover ring-4 ring-secondary ring-offset-4 ring-offset-base-100" />}
        <CoverText {...text} title={`font-card text-5xl leading-tight sm:text-6xl ${title}`} />
      </div>
      <SceneStage theme={theme} class={`shrink-0 ${photoKey ? "[--scene-height:clamp(16rem,44svh,32rem)]" : ""}`} />
    </header>
  );
}

export function PublicPageView(props: PublicPageProps) {
  const { page, theme, content, media, wishes, viewer, acceptsResponses, showWatermark, formAction, now, calendarBase, checkinQr, flash } = props;
  const coverKey = media.photos.find((photo) => photo.kind === "cover")?.storageKey;
  const personPhotos = new Map(media.photos.flatMap((photo) => (photo.personId === null ? [] : [[photo.personId, photo.storageKey] as const])));
  const spec = occasionSpec(page.occasion);
  const locale = isLocale(page.locale) ? page.locale : DEFAULT_LOCALE;
  const m = publicMessages(locale);
  const formal = spec?.register === "formal";
  const greeting = { before: formal ? m.greetingFormal : m.greetingCasual, after: formal ? m.nameSuffixFormal : m.nameSuffixCasual };
  const isInvitation = page.kind === "invitation";
  const countdownTarget = isInvitation ? nextEventInstant(content.events, now) : null;
  const cover = { page, viewer, greeting, from: m.from(page.senderName), photoKey: coverKey };
  return (
    <Document title={page.title || brand.name} theme={theme} lang={locale} noindex>
      <main class="bg-base-100">
        {isSceneTheme(theme) ? <SceneCover theme={theme} {...cover} /> : <Cover {...cover} />}
        <div class="mx-auto flex max-w-xl flex-col gap-12 px-5 py-12">
          {flash && <Flash code={flash} text={publicFlash(m, flash)} />}
          {media.music && <MusicBlock track={media.music} />}
          <TextBlock text={page.openingText} />
          {page.kind === "card" && <TextBlock text={page.message} emphasis />}
          {isInvitation && <PeopleBlock people={content.people} photos={personPhotos} m={m} />}
          {countdownTarget && <Countdown target={countdownTarget} labels={{ title: m.countdown, days: m.days, hours: m.hours, minutes: m.minutes, seconds: m.seconds }} />}
          {isInvitation && <EventsBlock events={content.events} calendarBase={calendarBase} m={m} locale={locale} />}
          {isInvitation && <StoriesBlock stories={content.stories} m={m} />}
          {isInvitation && <GalleryBlock photos={media.photos.filter((photo) => photo.kind === "gallery")} m={m} />}
          <GiftsBlock gifts={content.gifts} m={m} />
          {isInvitation && checkinQr && <CheckinQrBlock src={checkinQr} m={m} />}
          {isInvitation && acceptsResponses && <RsvpBlock action={`${formAction}/rsvp`} viewer={viewer} m={m} />}
          {page.allowWishes && <WishesBlock action={`${formAction}/wishes`} wishes={wishes} viewer={viewer} open={acceptsResponses} m={m} />}
          <TextBlock text={page.closingText} />
        </div>
        {showWatermark && <footer class="pb-8 text-center text-xs opacity-60">{m.watermark}</footer>}
      </main>
    </Document>
  );
}
