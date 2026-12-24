import { Hono } from "hono";
import { z } from "zod";
import { toCsv } from "../../domain/csv";
import { guestPath } from "../../domain/guest-link";
import { occasionSpec } from "../../domain/occasions";
import { DEFAULT_COUNTRY, isCountryCode, mostCommonCountry, normalizePhone } from "../../domain/phone";
import { parseRecipientLines } from "../../domain/recipient-import";
import { buildShareText, whatsappUrl } from "../../domain/whatsapp";
import { optionalText, requiredText } from "../../lib/form-fields";
import { apiError, apiOk, parseId, parseJson } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import { guestDataPurgeDate } from "../privacy/guest-data.repository";
import type { PageRow } from "../pages/pages.repository";
import {
  addRecipients,
  countRecipients,
  deleteRecipient,
  findRecipient,
  listRecipients,
  markSent,
  maxRecipientsFor,
  type RecipientWithRsvp,
} from "./recipients.repository";

const MAX_IMPORT_LINES = 500;
const country = z.string().refine(isCountryCode).default(DEFAULT_COUNTRY);
const addSchema = z.strictObject({ name: requiredText(80), phone: optionalText(30), country });
const importSchema = z.strictObject({ lines: z.string().max(60000), country });

export const recipientsRoutes = new Hono<PageEnv>();

function hostNames(page: PageRow): string {
  return page.senderName || page.title;
}

function withLinks(page: PageRow, baseUrl: string, recipient: RecipientWithRsvp) {
  const link = new URL(guestPath(page.slug, recipient.name, recipient.code), baseUrl).toString();
  const text = buildShareText({
    kind: page.kind,
    occasionLabel: occasionSpec(page.occasion)?.label ?? "",
    recipientName: recipient.name,
    hostNames: hostNames(page),
    link,
  });
  const { id, name, phone, sentAt, openedAt, attendance, pax } = recipient;
  return { id, name, phone, sentAt, openedAt, attendance, pax, link, whatsappUrl: whatsappUrl(phone, text) };
}

/** PRD §7: each plan caps personal recipients; adding past the cap is refused as a whole. */
async function fitsPlan(db: PageEnv["Variables"]["db"], page: PageRow, adding: number): Promise<boolean> {
  const max = await maxRecipientsFor(db, page.planId);
  return max === null || (await countRecipients(db, page.id)) + adding <= max;
}

const ATTENDANCE_LABELS: Record<string, string> = { yes: "Hadir", no: "Tidak hadir", maybe: "Ragu" };
const CSV_HEADER = ["Nama", "Nomor WhatsApp", "Link personal", "Dikirim", "Dibuka", "Kehadiran", "Jumlah orang"];

recipientsRoutes.get("/recipients.csv", async (c) => {
  const page = c.get("page");
  const rows = await listRecipients(c.get("db"), page.id);
  const lines = rows.map((row) => {
    const { link } = withLinks(page, c.env.BASE_URL, row);
    const attendance = row.attendance ? (ATTENDANCE_LABELS[row.attendance] ?? row.attendance) : "";
    return [row.name, row.phone, link, row.sentAt, row.openedAt, attendance, row.pax];
  });
  return c.body(toCsv([CSV_HEADER, ...lines]), 200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="${page.slug}-penerima.csv"`,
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
  const [rows, maxRecipients] = await Promise.all([listRecipients(db, page.id), maxRecipientsFor(db, page.planId)]);
  return c.json({
    recipients: rows.map((row) => withLinks(page, c.env.BASE_URL, row)),
    maxRecipients,
    country: mostCommonCountry(rows.map((row) => row.phone)),
    // BR-05: when guest data went, or when it will.
    guestData: { purgedAt: page.guestDataPurgedAt, purgeOn: page.archivedAt ? guestDataPurgeDate(page.archivedAt) : null },
  });
});

recipientsRoutes.post("/recipients", async (c) => {
  const page = c.get("page");
  const body = await parseJson(c, addSchema);
  if (!body) return apiError(c, "invalid_input");
  const phone = body.phone ? normalizePhone(body.phone, body.country) : null;
  if (body.phone && !phone) return apiError(c, "phone_invalid");
  if (!(await fitsPlan(c.get("db"), page, 1))) return apiError(c, "recipient_limit");
  await addRecipients(c.get("db"), page.id, [{ name: body.name, phone }], c.get("now")());
  return apiOk(c);
});

/** Saves the readable lines and returns the rest, so the owner can fix them. */
recipientsRoutes.post("/recipients/import", async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const body = await parseJson(c, importSchema);
  if (!body) return apiError(c, "invalid_input");
  const { accepted, rejected } = parseRecipientLines(body.lines, body.country);
  if (accepted.length === 0 || accepted.length > MAX_IMPORT_LINES) return apiError(c, "import_empty");
  if (!(await fitsPlan(db, page, accepted.length))) return apiError(c, "recipient_limit");
  await addRecipients(db, page.id, accepted, c.get("now")());
  return c.json({ added: accepted.length, rejected });
});

recipientsRoutes.delete("/recipients/:rid{[0-9]+}", async (c) => {
  const recipientId = parseId(c.req.param("rid"));
  if (recipientId === null) return c.notFound();
  await deleteRecipient(c.get("db"), c.get("page").id, recipientId);
  return apiOk(c);
});
