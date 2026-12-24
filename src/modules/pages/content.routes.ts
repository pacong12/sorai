import { Hono } from "hono";
import { z } from "zod";
import { timezones } from "../../db/schema";
import { isLocalDateTime } from "../../domain/datetime";
import { occasionSpec } from "../../domain/occasions";
import { parseHttpsUrl } from "../../domain/safe-url";
import { optionalInt, optionalText, requiredText } from "../../lib/form-fields";
import { parseForm, parseId, redirectWithMessage } from "../../lib/http";
import { addEvent, addGift, addPerson, addStory, deleteContent, isContentSection } from "./page-content.repository";
import type { PageEnv } from "./page-access";

const personSchema = z.object({
  role: z.enum(["groom", "bride", "celebrant", "child", "host", "sender"]),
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
  timezone: z.enum(timezones),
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

export const contentRoutes = new Hono<PageEnv>();

const editorPath = (pageId: number) => `/dashboard/p/${pageId}`;

contentRoutes.post("/people", async (c) => {
  const page = c.get("page");
  const form = await parseForm(c, personSchema);
  const allowedRoles: readonly string[] = occasionSpec(page.occasion)?.personRoles ?? [];
  if (!form || !allowedRoles.includes(form.role)) return redirectWithMessage(c, editorPath(page.id), "invalid_input");
  await addPerson(c.get("db"), { ...form, pageId: page.id });
  return redirectWithMessage(c, editorPath(page.id), "ok_saved");
});

contentRoutes.post("/events", async (c) => {
  const page = c.get("page");
  if (page.kind !== "invitation") return c.notFound();
  const form = await parseForm(c, eventSchema);
  if (!form) return redirectWithMessage(c, editorPath(page.id), "datetime_invalid");
  const mapsUrl = form.mapsUrl ? parseHttpsUrl(form.mapsUrl) : null;
  if (form.mapsUrl && !mapsUrl) return redirectWithMessage(c, editorPath(page.id), "maps_url_invalid");
  await addEvent(c.get("db"), { ...form, mapsUrl, pageId: page.id });
  return redirectWithMessage(c, editorPath(page.id), "ok_saved");
});

contentRoutes.post("/gifts", async (c) => {
  const page = c.get("page");
  const form = await parseForm(c, giftSchema);
  if (!form) return redirectWithMessage(c, editorPath(page.id), "invalid_input");
  await addGift(c.get("db"), { ...form, pageId: page.id });
  return redirectWithMessage(c, editorPath(page.id), "ok_saved");
});

contentRoutes.post("/stories", async (c) => {
  const page = c.get("page");
  const form = await parseForm(c, storySchema);
  if (!form) return redirectWithMessage(c, editorPath(page.id), "invalid_input");
  await addStory(c.get("db"), { ...form, pageId: page.id });
  return redirectWithMessage(c, editorPath(page.id), "ok_saved");
});

contentRoutes.post("/:section/:rowId/delete", async (c) => {
  const page = c.get("page");
  const section = c.req.param("section");
  const rowId = parseId(c.req.param("rowId"));
  if (!isContentSection(section) || rowId === null) return c.notFound();
  await deleteContent(c.get("db"), section, page.id, rowId);
  return redirectWithMessage(c, editorPath(page.id), "ok_saved");
});
