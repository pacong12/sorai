import { type Context, Hono } from "hono";
import { z } from "zod";
import type { Db } from "../../db/client";
import { personRoles } from "../../db/schema";
import { isLocalDateTime } from "../../domain/datetime";
import { occasionSpec } from "../../domain/occasions";
import { parseHttpsUrl } from "../../domain/safe-url";
import { isTimezone } from "../../domain/timezones";
import { optionalInt, optionalText, requiredText } from "../../lib/form-fields";
import { parseId, redirectWithMessage } from "../../lib/http";
import { err, ok, type Result } from "../../lib/result";
import type { PageEnv } from "./page-access";
import { deleteContent, isContentSection, saveEvent, saveGift, savePerson, saveStory, type ContentSection } from "./page-content.repository";
import type { PageRow } from "./pages.repository";
import { personMediaKeys } from "../media/media.repository";
import { mediaObjectKey } from "../media/media.routes";

const personSchema = z.object({
  role: z.enum(personRoles),
  fullName: requiredText(120),
  nickname: optionalText(40),
  parentsText: optionalText(200),
  age: optionalInt(0, 150),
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
  dressCode: optionalText(80),
});

const giftSchema = z.object({
  kind: z.enum(["bank", "ewallet", "address"]),
  provider: requiredText(40),
  accountNumber: requiredText(200),
  holderName: requiredText(80),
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
    const parsed = parseWith(eventSchema)(body);
    if (!parsed.ok) return err("datetime_invalid");
    const mapsUrl = parsed.value.mapsUrl ? parseHttpsUrl(parsed.value.mapsUrl) : null;
    if (parsed.value.mapsUrl && !mapsUrl) return err("maps_url_invalid");
    return ok({ ...parsed.value, mapsUrl });
  },
  save: saveEvent,
};

const gifts: Section<z.infer<typeof giftSchema>> = { parse: parseWith(giftSchema), save: saveGift };
const stories: Section<z.infer<typeof storySchema>> = { parse: parseWith(storySchema), save: saveStory };

export const contentRoutes = new Hono<PageEnv>();

const editorPath = (pageId: number) => `/dashboard/p/${pageId}`;

/** Registers "add" (POST /section) and "update" (POST /section/:rowId) for one editor section. */
function registerSection<V>(path: ContentSection, section: Section<V>) {
  const handle = async (c: Context<PageEnv>, rowId: number | null) => {
    const page = c.get("page");
    const parsed = section.parse(await c.req.parseBody(), page);
    if (parsed === null) return c.notFound();
    if (!parsed.ok) return redirectWithMessage(c, editorPath(page.id), parsed.error);
    const saved = await section.save(c.get("db"), page.id, parsed.value, rowId);
    return saved ? redirectWithMessage(c, editorPath(page.id), "ok_saved") : c.notFound();
  };
  contentRoutes.post(`/${path}`, (c) => handle(c, null));
  contentRoutes.post(`/${path}/:rowId{[0-9]+}`, (c) => {
    const rowId = parseId(c.req.param("rowId"));
    return rowId === null ? c.notFound() : handle(c, rowId);
  });
}

registerSection("people", people);
registerSection("events", events);
registerSection("gifts", gifts);
registerSection("stories", stories);

contentRoutes.post("/:section/:rowId/delete", async (c) => {
  const page = c.get("page");
  const section = c.req.param("section");
  const rowId = parseId(c.req.param("rowId"));
  if (!isContentSection(section) || rowId === null) return c.notFound();
  // The photo rows cascade with the person; their R2 objects have to be removed here.
  const photoKeys = section === "people" ? await personMediaKeys(c.get("db"), page.id, rowId) : [];
  await deleteContent(c.get("db"), section, page.id, rowId);
  if (photoKeys.length > 0) await c.env.MEDIA.delete(photoKeys.map(mediaObjectKey));
  return redirectWithMessage(c, editorPath(page.id), "ok_saved");
});
