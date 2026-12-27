import { type Context, Hono } from "hono";
import { z } from "zod";
import type { Db } from "../../db/client";
import { giftKinds, personRoles } from "../../db/schema";
import { isLocalDateTime } from "../../domain/datetime";
import { MAX_NUMBER_VALUE, MAX_NUMBERS } from "../../domain/page-numbers";
import { asksGifts } from "../../domain/occasion-content";
import { occasionSpec } from "../../domain/occasions";
import { parseHttpsUrl } from "../../domain/safe-url";
import { isTimezone } from "../../domain/timezones";
import { optionalText, requiredText } from "../../lib/form-fields";
import { apiError, apiOk, parseId, readJson } from "../../lib/http";
import { err, ok, type Result } from "../../lib/result";
import { pictureObjectKey, setPicture } from "../design/design.repository";
import type { PageEnv } from "./page-access";
import { countNumbers, deleteContent, isContentSection, saveEvent, saveGift, saveNumber, savePerson, saveStory, type ContentSection } from "./page-content.repository";
import type { PageRow } from "./pages.repository";
import { personMediaKeys } from "../media/media.repository";
import { mediaObjectKey } from "../media/media.routes";

const personSchema = z.object({
  role: z.enum(personRoles),
  fullName: requiredText(120),
  nickname: optionalText(40),
  parentsText: optionalText(200),
  age: z.number().int().min(0).max(150).nullable().default(null),
});

const eventSchema = z.object({
  title: requiredText(80),
  startsAt: z.string().refine(isLocalDateTime),
  endsAt: z
    .string()
    .optional()
    .transform((value) => (value ? value : null))
    .refine((value) => value === null || isLocalDateTime(value)),
  timezone: z.string().refine(isTimezone),
  venueName: requiredText(120),
  address: requiredText(300),
  mapsUrl: optionalText(500),
  latitude: z.number().min(-90).max(90).nullable().default(null),
  longitude: z.number().min(-180).max(180).nullable().default(null),
  dressCode: optionalText(80),
  note: optionalText(300),
  isPrivate: z.boolean().default(false),
});

const TIME_FIELDS = new Set(["startsAt", "endsAt", "timezone"]);

/** Links may be longer. */
const MAX_ACCOUNT_LENGTH = 200;
const giftSchema = z.object({
  kind: z.enum(giftKinds),
  provider: requiredText(40),
  accountNumber: requiredText(500),
  holderName: z.string().trim().max(80).default(""),
});

const storySchema = z.object({ title: requiredText(80), happenedOn: optionalText(10), body: requiredText(1000) });

type Section<V> = {
  parse: (body: unknown, page: PageRow) => Result<V, string> | null;
  save: (db: Db, pageId: number, values: V, rowId: number | null) => Promise<boolean>;
};

const parseWith =
  <S extends z.ZodType>(schema: S) =>
  (body: unknown): Result<z.infer<S>, string> => {
    const result = schema.safeParse(body);
    return result.success ? ok(result.data) : err("invalid_input");
  };

const people: Section<z.infer<typeof personSchema>> = {
  parse: (body, page) => {
    if (page.kind !== "invitation") return null;
    const parsed = parseWith(personSchema)(body);
    const allowed: readonly string[] = occasionSpec(page.occasion)?.personRoles ?? [];
    return parsed.ok && !allowed.includes(parsed.value.role) ? err("invalid_input") : parsed;
  },
  save: savePerson,
};

const events: Section<z.infer<typeof eventSchema>> = {
  // null = not available for this kind of page (404).
  parse: (body, page) => {
    if (page.kind !== "invitation") return null;
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) return err(parsed.error.issues.some((issue) => TIME_FIELDS.has(String(issue.path[0]))) ? "datetime_invalid" : "invalid_input");
    const mapsUrl = parsed.data.mapsUrl ? parseHttpsUrl(parsed.data.mapsUrl) : null;
    if (parsed.data.mapsUrl && !mapsUrl) return err("maps_url_invalid");
    if ((parsed.data.latitude === null) !== (parsed.data.longitude === null)) return err("invalid_input");
    return ok({ ...parsed.data, mapsUrl });
  },
  save: saveEvent,
};

const gifts: Section<z.infer<typeof giftSchema>> = {
  parse: (body, page) => {
    if (!asksGifts(page.occasion)) return null;
    const parsed = parseWith(giftSchema)(body);
    if (!parsed.ok) return parsed;
    const gift = parsed.value;
    if (gift.kind !== "link") return gift.holderName && gift.accountNumber.length <= MAX_ACCOUNT_LENGTH ? parsed : err("invalid_input");
    const url = parseHttpsUrl(gift.accountNumber);
    return url ? ok({ ...gift, accountNumber: url, holderName: "" }) : err("gift_url_invalid");
  },
  save: saveGift,
};
const stories: Section<z.infer<typeof storySchema>> = {
  parse: (body, page) => (page.kind === "invitation" ? parseWith(storySchema)(body) : null),
  save: saveStory,
};

const numberSchema = z.object({ value: requiredText(MAX_NUMBER_VALUE), label: requiredText(80) });
const numbers: Section<z.infer<typeof numberSchema>> = {
  parse: (body, page) => (page.format === "wrapped" ? parseWith(numberSchema)(body) : null),
  save: async (db, pageId, values, rowId) => (rowId === null && (await countNumbers(db, pageId)) >= MAX_NUMBERS ? false : saveNumber(db, pageId, values, rowId)),
};

export const contentRoutes = new Hono<PageEnv>();

/** T-112: the picture of a drawn invitation holds the names, the date and the place. Without one, chats show the picture the server makes. */
async function dropOldPicture(c: Context<PageEnv>, section: ContentSection) {
  if (section !== "people" && section !== "events") return;
  const old = await setPicture(c.get("db"), c.get("page").id, null);
  if (old) await c.env.MEDIA.delete(pictureObjectKey(old));
}

/** Registers "add" (POST /section) and "update" (PUT /section/:rowId) for one editor section. */
function registerSection<V>(path: ContentSection, section: Section<V>) {
  const handle = async (c: Context<PageEnv>, rowId: number | null) => {
    const page = c.get("page");
    const parsed = section.parse(await readJson(c), page);
    if (parsed === null) return c.notFound();
    if (!parsed.ok) return apiError(c, parsed.error);
    const saved = await section.save(c.get("db"), page.id, parsed.value, rowId);
    if (!saved) return c.notFound();
    await dropOldPicture(c, path);
    return apiOk(c);
  };
  contentRoutes.post(`/${path}`, (c) => handle(c, null));
  contentRoutes.put(`/${path}/:rowId{[0-9]+}`, (c) => {
    const rowId = parseId(c.req.param("rowId"));
    return rowId === null ? c.notFound() : handle(c, rowId);
  });
}

registerSection("people", people);
registerSection("events", events);
registerSection("gifts", gifts);
registerSection("stories", stories);
registerSection("numbers", numbers);

contentRoutes.delete("/:section{people|events|gifts|stories|numbers}/:rowId{[0-9]+}", async (c) => {
  const page = c.get("page");
  const section = c.req.param("section");
  const rowId = parseId(c.req.param("rowId"));
  if (!isContentSection(section) || rowId === null) return c.notFound();
  // The photo rows cascade with the person; their R2 objects have to be removed here.
  const photoKeys = section === "people" ? await personMediaKeys(c.get("db"), page.id, rowId) : [];
  await deleteContent(c.get("db"), section, page.id, rowId);
  await dropOldPicture(c, section);
  if (photoKeys.length > 0) await c.env.MEDIA.delete(photoKeys.map(mediaObjectKey));
  return apiOk(c);
});
