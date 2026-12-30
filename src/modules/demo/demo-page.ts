import { sampleNumbers } from "../../i18n/number-samples";
import type { Sticker } from "../../domain/stickers";
import { defaultGalleryLayout } from "../../domain/gallery";
import { contentOf, usesStories, wishesByDefault, type OccasionDetails } from "../../domain/occasion-content";
import { OCCASIONS, type Occasion } from "../../domain/occasions";
import type { PageFormat } from "../../domain/page-formats";
import { DEFAULT_TIMEZONE } from "../../domain/timezones";
import { demoTexts } from "../../i18n/demo-texts";
import type { Locale } from "../../i18n/locales";
import { siteMessages } from "../../i18n/site-messages";
import { starterText } from "../../i18n/starter-texts";
import { assetUrl } from "../../lib/assets";
import type { PageMedia } from "../media/media.repository";
import type { PageContent } from "../pages/page-content.repository";
import type { PageRow } from "../pages/pages.repository";
import type { WishRow } from "../responses/responses.repository";
import { demoMusic, SAMPLES } from "./samples";

const DAY_MS = 24 * 60 * 60 * 1000;
const SATURDAY = 6;
/** Far enough ahead that the countdown always has something to count. */
const DAYS_AHEAD = 60;

const pageId = 0;
const picture = (name: string) => assetUrl(`/assets/photos/${name}.jpg`);
const dayFrom = (now: string, days: number) => new Date(Date.parse(now) + days * DAY_MS);
const localDate = (day: Date) => day.toISOString().slice(0, 10);

/** What an occasion's page says; not every occasion has every text. */
type SampleTexts = { title?: string; sender?: string; venue?: string; dressCode?: string; parents?: string[]; details?: OccasionDetails; stories?: { title: string; body: string }[] };
const textsOf = (occasion: Occasion, locale: Locale): SampleTexts => demoTexts(locale)[occasion];

/** The title on the cover of an occasion's demo, also printed on the catalog pictures. */
export const demoTitle = (occasion: Occasion, locale: Locale): string => SAMPLES[occasion].title ?? textsOf(occasion, locale).title ?? "";

const SAMPLE_STICKERS: readonly Sticker[] = ["heart", "party", "bouquet"];

type DemoPage = { page: PageRow; content: PageContent; media: PageMedia; wishes: WishRow[]; guest: string };

/** A complete page that exists only here: nothing is read from or written to the database. */
export function demoPage(occasion: Occasion, format: PageFormat, locale: Locale, now: string, galleryLayout = defaultGalleryLayout(occasion)): DemoPage {
  const sample = SAMPLES[occasion];
  const tune = demoMusic(occasion);
  const texts = textsOf(occasion, locale);
  const { wishes, bank } = demoTexts(locale);
  const title = demoTitle(occasion, locale);
  const senderName = sample.sender ?? texts.sender ?? "";
  const { kind } = OCCASIONS[occasion];
  const starter = starterText(locale, occasion);
  const guests = siteMessages(locale).sampleGuests;
  const soon = dayFrom(now, DAYS_AHEAD);
  const day = localDate(dayFrom(soon.toISOString(), (SATURDAY - soon.getUTCDay() + 7) % 7));
  const details: OccasionDetails = { ...sample.details, ...texts.details };
  if (contentOf(occasion).details.includes("birthDate")) details.birthDate = localDate(dayFrom(now, -7));
  const people = (sample.people ?? []).map(({ role, name, age }, index) => ({ id: index + 1, pageId, role, fullName: name, nickname: null, parentsText: texts.parents?.[index] ?? null, age: age ?? null, sortOrder: index }));
  const photo = (id: number, kind: PageMedia["photos"][number]["kind"], name: string, personId: number | null = null) => ({ id, kind, personId, storageKey: picture(name) });
  return {
    page: {
      id: pageId,
      slug: "demo",
      kind,
      occasion,
      templateId: 0,
      format,
      planId: 0,
      status: "published",
      title,
      senderName,
      message: starter.message,
      openingText: starter.opening,
      closingText: starter.closing,
      allowWishes: wishesByDefault(occasion),
      locale,
      rsvpDeadline: null,
      askFoodNote: false,
      details,
      hiddenParts: [],
      galleryLayout,
      youtubeId: null,
      nameFont: "classic",
      tint: "",
      opensAt: null,
      opensZone: null,
      sendTo: null,
      mailedAt: null,
      signToken: null,
      lockHash: null,
      lockQuestion: null,
      discountId: null,
      extras: [],
      grantedItems: {},
      musicTrackId: null,
      suspendedReason: null,
      checkinPinHash: null,
      publishedAt: now,
      expiresAt: null,
      archivedAt: null,
      guestDataPurgedAt: null,
      lockVersion: 0,
      createdAt: now,
      updatedAt: now,
    },
    content: {
      people,
      events: (sample.events ?? []).map(({ from, to, hasDressCode }, index) => ({
        id: index + 1,
        pageId,
        title: starter.events[index] ?? title,
        startsAt: `${day}T${from}`,
        endsAt: `${day}T${to}`,
        timezone: DEFAULT_TIMEZONE,
        venueName: sample.venue ?? texts.venue ?? "",
        address: sample.address ?? "",
        mapsUrl: null,
        latitude: null,
        longitude: null,
        dressCode: hasDressCode ? (texts.dressCode ?? null) : null,
        note: null,
        isPrivate: false,
        sortOrder: index,
      })),
      gifts: sample.hasGifts ? [{ id: 1, pageId, kind: "bank", provider: bank, accountNumber: "1234567890", holderName: sample.people?.[0]?.name ?? senderName, sortOrder: 0 }] : [],
      stories: usesStories(occasion) ? (texts.stories ?? []).map((story, index) => ({ id: index + 1, pageId, ...story, happenedOn: sample.storyDates?.[index] ?? null, sortOrder: index })) : [],
      numbers: format === "wrapped" ? sampleNumbers(locale).map((number, index) => ({ id: index + 1, pageId, ...number, sortOrder: index })) : [],
    },
    media: {
      photos: [
        photo(1, "cover", sample.cover),
        ...(sample.people ?? []).flatMap((person, index) => (person.photo ? [photo(10 + index, "person", person.photo, index + 1)] : [])),
        ...sample.gallery.map((name, index) => photo(20 + index, "gallery", name)),
      ],
      music: { id: 1, title: tune.title, artist: tune.artist, storageKey: assetUrl(`/assets/music/${tune.file}.mp3`) },
      video: null,
    },
    wishes: kind === "invitation" ? wishes.map((message, index) => ({ id: index + 1, name: guests[index + 1] ?? "", message, sticker: SAMPLE_STICKERS[index] ?? null, isHidden: false, createdAt: now, voiceKey: null })) : [],
    guest: guests[0] ?? "",
  };
}
