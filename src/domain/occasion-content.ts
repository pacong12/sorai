import { isLocalDate } from "./datetime";
import { type Occasion, occasionSpec, type PersonRole } from "./occasions";
import { normalizePhone } from "./phone";

/** Extra facts only some occasions ask for. All are optional and stored as text on the page. */
type DetailSpec = { type: "text" | "lines" | "number" | "date" | "phone"; max: number };

export const DETAIL_SPECS = {
  quote: { type: "lines", max: 600 },
  quoteSource: { type: "text", max: 80 },
  giftIdeas: { type: "lines", max: 600 },
  birthDate: { type: "date", max: 10 },
  /** Grams and centimetres. */
  birthWeight: { type: "number", max: 9_999 },
  birthLength: { type: "number", max: 99 },
  prayer: { type: "lines", max: 600 },
  purpose: { type: "lines", max: 300 },
  agenda: { type: "lines", max: 1000 },
  campus: { type: "text", max: 120 },
  major: { type: "text", max: 120 },
  degree: { type: "text", max: 60 },
  bring: { type: "lines", max: 600 },
  contactName: { type: "text", max: 80 },
  contactPhone: { type: "phone", max: 30 },
  years: { type: "number", max: 100 },
  apology: { type: "lines", max: 300 },
  hopes: { type: "lines", max: 600 },
  zodiac: { type: "text", max: 60 },
  highlights: { type: "lines", max: 1000 },
  reason: { type: "lines", max: 600 },
  achievement: { type: "text", max: 120 },
  turning: { type: "number", max: 150 },
} as const satisfies Record<string, DetailSpec>;

export type DetailKey = keyof typeof DETAIL_SPECS;
export type OccasionDetails = Partial<Record<DetailKey, string>>;

/** One part of the page's body. Parts without content are left out. */
export type PagePart = "opening" | "message" | "quote" | "people" | "facts" | "years" | "purpose" | "prayer" | "countdown" | "events" | "agenda" | "bring" | "contact" | "stories" | "gallery" | "video" | "giftIdeas" | "gifts" | "occasionLine" | "apology" | "hopes" | "highlights" | "reason" | "voice" | "notes";

/** The owner's cover photo: its frame, and which side of the title it hangs on. */
export type CoverPhoto = { frame: "arch" | "circle" | "portrait" | "polaroid" | "wide"; place: "above" | "below" };

type OccasionContent = {
  details: readonly DetailKey[];
  cover: CoverPhoto;
  /** pair: side by side; overlap: two joined circles; single: one large photo; none: the editor asks for no photos of people. */
  peoplePhotos: "pair" | "overlap" | "single" | "none";
  parts: readonly PagePart[];
};

/** A greeting card has a sender and a message, never people, events or an RSVP. */
const card = (frame: CoverPhoto["frame"], place: CoverPhoto["place"], details: readonly DetailKey[], parts: readonly PagePart[]): OccasionContent => ({ details, cover: { frame, place }, peoplePhotos: "none", parts: ["opening", ...parts.flatMap((part) => (part === "message" ? [part, "voice" as const] : [part])), "notes", "gifts"] });

/** What each occasion asks for, and in which order guests read it. */
export const OCCASION_CONTENT: Record<Occasion, OccasionContent> = {
  wedding: {
    details: ["quote", "quoteSource"],
    cover: { frame: "arch", place: "above" },
    peoplePhotos: "pair",
    parts: ["opening", "quote", "people", "countdown", "events", "stories", "gallery", "video", "gifts"],
  },
  birthday: {
    details: ["giftIdeas"],
    cover: { frame: "circle", place: "above" },
    peoplePhotos: "single",
    parts: ["opening", "people", "gallery", "video", "countdown", "events", "stories", "giftIdeas", "gifts"],
  },
  aqiqah: {
    details: ["birthDate", "birthWeight", "birthLength", "prayer"],
    cover: { frame: "circle", place: "below" },
    peoplePhotos: "single",
    parts: ["opening", "people", "facts", "prayer", "countdown", "events", "gallery", "video", "stories", "gifts"],
  },
  khitanan: {
    details: ["prayer"],
    cover: { frame: "arch", place: "below" },
    peoplePhotos: "single",
    parts: ["opening", "people", "prayer", "gallery", "video", "countdown", "events", "stories", "gifts"],
  },
  syukuran: {
    details: ["purpose", "agenda"],
    cover: { frame: "wide", place: "above" },
    peoplePhotos: "none",
    parts: ["opening", "purpose", "countdown", "events", "agenda", "gallery", "video", "people", "stories", "gifts"],
  },
  graduation: {
    details: ["campus", "major", "degree"],
    cover: { frame: "portrait", place: "above" },
    peoplePhotos: "single",
    parts: ["opening", "people", "facts", "stories", "gallery", "video", "countdown", "events", "gifts"],
  },
  gathering: {
    details: ["agenda", "bring", "contactName", "contactPhone"],
    cover: { frame: "wide", place: "below" },
    peoplePhotos: "none",
    parts: ["opening", "countdown", "events", "agenda", "bring", "contact", "people", "stories", "gallery", "video", "gifts"],
  },
  anniversary: {
    details: ["years"],
    cover: { frame: "polaroid", place: "below" },
    peoplePhotos: "overlap",
    parts: ["years", "opening", "people", "gallery", "video", "stories", "countdown", "events", "gifts"],
  },
  engagement: {
    details: ["quote", "quoteSource"],
    cover: { frame: "circle", place: "above" },
    peoplePhotos: "overlap",
    parts: ["opening", "people", "stories", "countdown", "events", "quote", "gallery", "video", "gifts"],
  },
  baby_shower: {
    details: ["giftIdeas"],
    cover: { frame: "circle", place: "below" },
    peoplePhotos: "none",
    parts: ["opening", "people", "countdown", "events", "giftIdeas", "gallery", "video", "stories", "gifts"],
  },
  housewarming: {
    details: ["bring", "contactName", "contactPhone"],
    cover: { frame: "polaroid", place: "above" },
    peoplePhotos: "none",
    parts: ["opening", "gallery", "video", "countdown", "events", "bring", "contact", "people", "stories", "gifts"],
  },
  eid_fitr: card("arch", "below", ["apology"], ["message", "apology", "gallery", "video"]),
  christmas: card("polaroid", "above", ["prayer"], ["message", "prayer", "gallery", "video"]),
  lunar_new_year: card("circle", "below", ["zodiac", "hopes"], ["occasionLine", "message", "hopes", "gallery", "video"]),
  new_year: card("wide", "above", ["highlights", "hopes"], ["highlights", "gallery", "video", "message", "hopes"]),
  thank_you: card("portrait", "below", ["reason"], ["reason", "message", "gallery", "video"]),
  congratulations: card("polaroid", "below", ["achievement"], ["occasionLine", "message", "gallery", "video"]),
  birthday_card: card("circle", "above", ["turning", "hopes"], ["occasionLine", "message", "hopes", "gallery", "video"]),
  valentine: card("portrait", "above", ["quote", "quoteSource"], ["message", "gallery", "video", "quote"]),
  mothers_day: card("circle", "below", ["reason"], ["message", "reason", "gallery", "video"]),
};

export const contentOf = (occasion: string): OccasionContent => (Object.hasOwn(OCCASION_CONTENT, occasion) ? OCCASION_CONTENT[occasion as Occasion] : OCCASION_CONTENT.wedding);

/** The part guests read just before the gallery; only parts every owner knows by name. */
/** A card has none of these, so there is nothing to name. */
export function partBeforeGallery(occasion: string): "people" | "events" | "stories" | undefined {
  const { parts } = contentOf(occasion);
  const before = parts.slice(0, parts.indexOf("gallery")).reverse();
  // Few parties and family events tell a story, so its place there says nothing to the owner.
  return before.find((part) => part === "people" || part === "events" || (part === "stories" && usesStories(occasion))) as "people" | "events" | "stories" | undefined;
}

const STORY_OCCASIONS: readonly string[] = ["wedding", "engagement", "anniversary", "birthday", "graduation"];
export const usesStories = (occasion: string) => STORY_OCCASIONS.includes(occasion);

const GIFT_CARDS: readonly string[] = ["eid_fitr", "lunar_new_year", "birthday_card"];
/** Money suits every invitation, but only the cards that go with THR, angpao or a birthday present. */
export const asksGifts = (occasion: string) => occasionSpec(occasion)?.kind === "invitation" || GIFT_CARDS.includes(occasion);

const PARENT_ROLES: readonly PersonRole[] = ["groom", "bride", "child", "graduate"];
const AGE_OCCASIONS: readonly string[] = ["birthday", "khitanan"];
export const asksParents = (role: PersonRole) => PARENT_ROLES.includes(role);
export const asksAge = (occasion: string) => AGE_OCCASIONS.includes(occasion);

function cleanValue(key: DetailKey, raw: string): string | null {
  const { type, max } = DETAIL_SPECS[key];
  if (type === "number") return /^\d{1,5}$/.test(raw) && Number(raw) >= 1 && Number(raw) <= max ? String(Number(raw)) : null;
  if (raw.length > max) return null;
  if (type === "date") return isLocalDate(raw) ? raw : null;
  if (type === "phone") {
    const digits = normalizePhone(raw);
    return digits && `+${digits}`;
  }
  return raw;
}

/** Keeps what was filled in; names the first value that is wrong or belongs to another occasion. */
export function parseOccasionDetails(occasion: string, input: Record<string, string>): { ok: true; value: OccasionDetails } | { ok: false; key: string } {
  const allowed: readonly string[] = contentOf(occasion).details;
  const value: OccasionDetails = {};
  for (const [key, raw] of Object.entries(input)) {
    if (!allowed.includes(key)) return { ok: false, key };
    const text = raw.trim();
    if (!text) continue;
    const clean = cleanValue(key as DetailKey, text);
    if (clean === null) return { ok: false, key };
    value[key as DetailKey] = clean;
  }
  return { ok: true, value };
}

/** Parts a page can leave out, besides its occasion's own: the closing words, and for invitations the RSVP. */
export type HideablePart = PagePart | "closing" | "rsvp";

/** Without these a page cannot be published, so they are always on. */
const REQUIRED_PARTS: readonly HideablePart[] = ["people", "events", "message"];

/** Every part of the page in reading order. Gifts are only listed where the occasion asks for them. */
export function partsOf(occasion: string): readonly HideablePart[] {
  const parts = contentOf(occasion).parts.filter((part) => part !== "gifts" || asksGifts(occasion));
  return [...parts, ...(occasionSpec(occasion)?.kind === "invitation" ? (["rsvp"] as const) : []), "closing"];
}

export const isRequiredPart = (part: HideablePart) => REQUIRED_PARTS.includes(part);

/** The hidden parts in page order, or null when one of them is unknown or required. */
export function parseHiddenParts(occasion: string, input: readonly string[]): HideablePart[] | null {
  const parts = partsOf(occasion).filter((part) => !isRequiredPart(part));
  return input.every((name) => parts.some((part) => part === name)) ? parts.filter((part) => input.includes(part)) : null;
}

/** The part of the page a detail is printed in. */
export function partOfDetail(key: DetailKey): PagePart {
  switch (key) {
    case "quoteSource":
      return "quote";
    case "birthDate":
    case "birthWeight":
    case "birthLength":
    case "campus":
    case "major":
    case "degree":
      return "facts";
    case "contactName":
    case "contactPhone":
      return "contact";
    case "zodiac":
    case "achievement":
    case "turning":
      return "occasionLine";
    default:
      return key;
  }
}

/** Guests of a party wish the host well; a card only takes replies when its sender asks for them. */
export const wishesByDefault = (occasion: string) => occasionSpec(occasion)?.kind === "invitation" && occasion !== "gathering";
