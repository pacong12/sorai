import { liveHostname } from "../domains/domains.repository";
import { BASE_REGION } from "../../domain/regions";
import { Hono } from "hono";
import { z } from "zod";
import { INCLUDED_RECIPIENTS, isPaidFor } from "../../domain/billing";
import { toCsv } from "../../domain/csv";
import { guestPath, shareUrl } from "../../domain/guest-link";
import { DEFAULT_COUNTRY, isCountryCode, mostCommonCountry, normalizePhone } from "../../domain/phone";
import { parseRecipientLines, planImport } from "../../domain/recipient-import";
import { whatsappUrl } from "../../domain/whatsapp";
import { loadDashboardMessages } from "../../i18n/dashboard-messages";
import { DEFAULT_LOCALE, isLocale } from "../../i18n/locales";
import { publicMessages } from "../../i18n/public-messages";
import { buildShareText } from "../../i18n/share-texts";
import { optionalText, requiredText } from "../../lib/form-fields";
import { apiError, apiOk, parseId, parseJson } from "../../lib/http";
import { loadCoverage } from "../payments/billing.repository";
import type { PageEnv } from "../pages/page-access";
import { guestDataPurgeDate } from "../privacy/guest-data.repository";
import type { PageRow } from "../pages/pages.repository";
import {
  addPhones,
  addRecipients,
  arePrivateEvents,
  countRecipients,
  deleteRecipient,
  findRecipient,
  listNamesAndPhones,
  listPersonNames,
  listRecipients,
  markSent,
  updateRecipient,
  type PersonName,
  type RecipientWithRsvp,
} from "./recipients.repository";

const MAX_IMPORT_LINES = 500;
const country = z.string().refine(isCountryCode).default(DEFAULT_COUNTRY);
/** T-025: private events these recipients may see. Kept under D1's 100 bound values. */
const eventIds = z.array(z.number().int().positive()).max(40);
const recipientSchema = z.strictObject({ name: requiredText(80), phone: optionalText(30), country, eventIds: eventIds.default([]) });
const importSchema = z.strictObject({ lines: z.string().max(60000), country, eventIds: eventIds.default([]) });

export const recipientsRoutes = new Hono<PageEnv>();

type Home = { baseUrl: string; /** The own domain of the page, once it works. */ hostname: string | null };
const personalLink = (page: PageRow, { baseUrl, hostname }: Home, { name, code }: RecipientWithRsvp) => shareUrl(guestPath(page.slug, name, code), page.slug, baseUrl, hostname);

function withLinks(page: PageRow, people: PersonName[], home: Home, recipient: RecipientWithRsvp) {
  const link = personalLink(page, home, recipient);
  const { locale, kind, occasion, title, senderName } = page;
  const text = buildShareText({ locale, kind, occasion, title, senderName, people, recipientName: recipient.name, link, asksRsvp: !page.hiddenParts.includes("rsvp") });
  const { id, name, phone, sentAt, openedAt, attendance, pax, eventIds } = recipient;
  return { id, name, phone, sentAt, openedAt, attendance, pax, eventIds, link, whatsappUrl: whatsappUrl(phone, text) };
}

type Db = PageEnv["Variables"]["db"];

/** T-033: a draft takes any number, billed before it goes out; a published page needs the larger list paid first. null = no limit. */
async function maxRecipientsFor(db: Db, page: PageRow): Promise<number | null> {
  if (page.status === "draft") return null;
  const { covered, prices } = await loadCoverage(db, page, BASE_REGION);
  return isPaidFor("recipients", covered, prices) ? null : INCLUDED_RECIPIENTS;
}

/** Adding past the limit is refused as a whole. */
async function hasRoomFor(db: Db, page: PageRow, adding: number): Promise<boolean> {
  const max = await maxRecipientsFor(db, page);
  return max === null || (await countRecipients(db, page.id)) + adding <= max;
}

/** In the language of the dashboard, which passes it along. */
recipientsRoutes.get("/recipients.csv", async (c) => {
  const lang = c.req.query("lang") ?? "";
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const [m] = await loadDashboardMessages(locale);
  const page = c.get("page");
  const [rows, hostname] = await Promise.all([listRecipients(c.get("db"), page.id), liveHostname(c.get("db"), page.id)]);
  const lines = rows.map((row) => {
    const link = personalLink(page, { baseUrl: c.env.BASE_URL, hostname }, row);
    const attendance = row.attendance ? ((m.attendance as Record<string, string>)[row.attendance] ?? row.attendance) : "";
    return [row.name, row.phone, link, row.sentAt, row.openedAt, attendance, row.pax, row.foodNote];
  });
  const header = [m.name, m.whatsappNumber, m.personalLink, m.sent, m.opened, m.rsvp, publicMessages(locale).guests, m.foodNote];
  return c.body(toCsv([header, ...lines]), 200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="${page.slug}-guests.csv"`,
    "Cache-Control": "private, no-store",
  });
});

/** F-27: the dashboard opens WhatsApp in a new tab and records the send here. */
recipientsRoutes.post("/recipients/:rid{[0-9]+}/sent", async (c) => {
  const page = c.get("page");
  const recipientId = parseId(c.req.param("rid"));
  const recipient = recipientId === null ? undefined : await findRecipient(c.get("db"), page.id, recipientId);
  if (!recipient) return c.notFound();
  await markSent(c.get("db"), recipient.id, c.get("now")());
  return apiOk(c);
});

recipientsRoutes.get("/recipients", async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const [rows, people, maxRecipients, hostname] = await Promise.all([listRecipients(db, page.id), listPersonNames(db, page.id), maxRecipientsFor(db, page), liveHostname(db, page.id)]);
  return c.json({
    recipients: rows.map((row) => withLinks(page, people, { baseUrl: c.env.BASE_URL, hostname }, row)),
    maxRecipients,
    country: mostCommonCountry(rows.map((row) => row.phone)),
    // BR-05: when guest data went, or when it will.
    guestData: { purgedAt: page.guestDataPurgedAt, purgeOn: page.archivedAt ? guestDataPurgeDate(page.archivedAt) : null },
  });
});

recipientsRoutes.post("/recipients", async (c) => {
  const page = c.get("page");
  const body = await parseJson(c, recipientSchema);
  if (!body) return apiError(c, "invalid_input");
  if (!(await arePrivateEvents(c.get("db"), page.id, body.eventIds))) return apiError(c, "invalid_input");
  const phone = body.phone ? normalizePhone(body.phone, body.country) : null;
  if (body.phone && !phone) return apiError(c, "phone_invalid");
  if (!(await hasRoomFor(c.get("db"), page, 1))) return apiError(c, "recipient_limit");
  await addRecipients(c.get("db"), page.id, [{ name: body.name, phone }], body.eventIds, c.get("now")());
  return apiOk(c);
});

/** Saves the readable lines and returns the rest, so the owner can fix them. Guests already on the list are not added again. */
recipientsRoutes.post("/recipients/import", async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const body = await parseJson(c, importSchema);
  if (!body) return apiError(c, "invalid_input");
  if (!(await arePrivateEvents(db, page.id, body.eventIds))) return apiError(c, "invalid_input");
  const { accepted, rejected } = parseRecipientLines(body.lines, body.country);
  if (accepted.length === 0) return apiError(c, "import_empty");
  if (accepted.length > MAX_IMPORT_LINES) return apiError(c, "import_too_many");
  const { fresh, numbers, skipped } = planImport(accepted, await listNamesAndPhones(db, page.id));
  if (fresh.length > 0 && !(await hasRoomFor(db, page, fresh.length))) return apiError(c, "recipient_limit");
  await addRecipients(db, page.id, fresh, body.eventIds, c.get("now")());
  await addPhones(db, page.id, numbers);
  return c.json({ added: fresh.length, completed: numbers.length, skipped, rejected });
});

recipientsRoutes.put("/recipients/:rid{[0-9]+}", async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const recipientId = parseId(c.req.param("rid"));
  const recipient = recipientId === null ? undefined : await findRecipient(db, page.id, recipientId);
  if (!recipient) return c.notFound();
  const body = await parseJson(c, recipientSchema);
  if (!body || !(await arePrivateEvents(db, page.id, body.eventIds))) return apiError(c, "invalid_input");
  const phone = body.phone ? normalizePhone(body.phone, body.country) : null;
  if (body.phone && !phone) return apiError(c, "phone_invalid");
  await updateRecipient(db, recipient.id, { name: body.name, phone, eventIds: body.eventIds });
  return apiOk(c);
});

recipientsRoutes.delete("/recipients/:rid{[0-9]+}", async (c) => {
  const recipientId = parseId(c.req.param("rid"));
  if (recipientId === null) return c.notFound();
  await deleteRecipient(c.get("db"), c.get("page").id, recipientId);
  return apiOk(c);
});
