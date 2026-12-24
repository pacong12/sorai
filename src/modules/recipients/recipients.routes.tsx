import { Hono } from "hono";
import { z } from "zod";
import { toCsv } from "../../domain/csv";
import { guestPath } from "../../domain/guest-link";
import { occasionSpec } from "../../domain/occasions";
import { DEFAULT_COUNTRY, isCountryCode, mostCommonCountry, normalizePhone } from "../../domain/phone";
import { parseRecipientLines } from "../../domain/recipient-import";
import { buildShareText, whatsappUrl } from "../../domain/whatsapp";
import { optionalText, requiredText } from "../../lib/form-fields";
import { parseForm, parseId, redirectWithMessage } from "../../lib/http";
import { RecipientsView, type RecipientLinkRow } from "../../views/dashboard/recipients";
import type { PageEnv } from "../pages/page-access";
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
const addSchema = z.object({ name: requiredText(80), phone: optionalText(30), country });
const importSchema = z.object({ lines: z.string().max(60000), country });

export const recipientsRoutes = new Hono<PageEnv>();

const recipientsPath = (pageId: number) => `/dashboard/p/${pageId}/recipients`;

function hostNames(page: PageRow): string {
  return page.senderName || page.title;
}

function withLinks(page: PageRow, baseUrl: string, recipient: RecipientWithRsvp): RecipientLinkRow {
  const link = new URL(guestPath(page.slug, recipient.name, recipient.code), baseUrl).toString();
  const text = buildShareText({
    kind: page.kind,
    occasionLabel: occasionSpec(page.occasion)?.label ?? "",
    recipientName: recipient.name,
    hostNames: hostNames(page),
    link,
  });
  return { ...recipient, link, whatsappUrl: whatsappUrl(recipient.phone, text) };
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

/** F-27: records the send, then hands over to WhatsApp. */
recipientsRoutes.post("/recipients/:rid/whatsapp", async (c) => {
  const page = c.get("page");
  const recipientId = parseId(c.req.param("rid"));
  const recipient = recipientId === null ? undefined : await findRecipient(c.get("db"), page.id, recipientId);
  if (!recipient) return c.notFound();
  await markSent(c.get("db"), recipient.id, c.get("now")());
  const { whatsappUrl: target } = withLinks(page, c.env.BASE_URL, { ...recipient, attendance: null, pax: null });
  return c.redirect(target, 303);
});

recipientsRoutes.get("/recipients", async (c) => {
  const page = c.get("page");
  const rows = await listRecipients(c.get("db"), page.id);
  const recipients = rows.map((row) => withLinks(page, c.env.BASE_URL, row));
  return c.html(<RecipientsView page={page} recipients={recipients} country={mostCommonCountry(rows.map((row) => row.phone))} flash={c.req.query("msg")} />);
});

recipientsRoutes.post("/recipients", async (c) => {
  const page = c.get("page");
  const form = await parseForm(c, addSchema);
  if (!form) return redirectWithMessage(c, recipientsPath(page.id), "invalid_input");
  const phone = form.phone ? normalizePhone(form.phone, form.country) : null;
  if (form.phone && !phone) return redirectWithMessage(c, recipientsPath(page.id), "phone_invalid");
  if (!(await fitsPlan(c.get("db"), page, 1))) return redirectWithMessage(c, recipientsPath(page.id), "recipient_limit");
  await addRecipients(c.get("db"), page.id, [{ name: form.name, phone }], c.get("now")());
  return redirectWithMessage(c, recipientsPath(page.id), "ok_imported");
});

recipientsRoutes.post("/recipients/import", async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const form = await parseForm(c, importSchema);
  if (!form) return redirectWithMessage(c, recipientsPath(page.id), "invalid_input");
  const { accepted, rejected } = parseRecipientLines(form.lines, form.country);
  if (accepted.length === 0 || accepted.length > MAX_IMPORT_LINES) {
    return redirectWithMessage(c, recipientsPath(page.id), "import_empty");
  }
  if (!(await fitsPlan(db, page, accepted.length))) return redirectWithMessage(c, recipientsPath(page.id), "recipient_limit");
  await addRecipients(db, page.id, accepted, c.get("now")());
  if (rejected.length === 0) return redirectWithMessage(c, recipientsPath(page.id), "ok_imported");
  const rows = await listRecipients(db, page.id);
  const recipients = rows.map((row) => withLinks(page, c.env.BASE_URL, row));
  const rejectedLines = rejected.map((line) => `Baris ${line.line}: ${line.text}`);
  return c.html(<RecipientsView page={page} recipients={recipients} country={form.country} flash="import_partial" rejectedLines={rejectedLines} />);
});

recipientsRoutes.post("/recipients/:rid/delete", async (c) => {
  const page = c.get("page");
  const recipientId = parseId(c.req.param("rid"));
  if (recipientId === null) return c.notFound();
  await deleteRecipient(c.get("db"), page.id, recipientId);
  return redirectWithMessage(c, recipientsPath(page.id), "ok_saved");
});
