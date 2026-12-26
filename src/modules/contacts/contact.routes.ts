import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { isDayOfYear } from "../../domain/birthday";
import { DEFAULT_COUNTRY, isCountryCode, normalizePhone } from "../../domain/phone";
import { apiError, apiOk, parseJson } from "../../lib/http";
import { findContact, saveContact } from "./contacts.repository";

const contactSchema = z.strictObject({
  wantsNews: z.boolean(),
  wantsWhatsapp: z.boolean(),
  whatsapp: z.string().trim().max(30),
  country: z.string().max(2),
  birthday: z.union([z.literal(""), z.string().refine(isDayOfYear)]),
});

/** T-089: what someone lets us write to them about, and how. */
export const contactRoutes = new Hono<AppEnv>();

contactRoutes.get("/", async (c) => {
  const contact = await findContact(c.get("db"), c.get("user").id);
  const country = c.req.header("cf-ipcountry") ?? "";
  return c.json({ wantsNews: Boolean(contact?.newsSince), whatsapp: contact?.whatsapp ?? null, birthday: contact?.birthday ?? null, country: isCountryCode(country) ? country : DEFAULT_COUNTRY });
});

contactRoutes.put("/", async (c) => {
  const body = await parseJson(c, contactSchema);
  if (!body || !isCountryCode(body.country)) return apiError(c, "invalid_input");
  const whatsapp = body.wantsWhatsapp ? normalizePhone(body.whatsapp, body.country) : null;
  if (body.wantsWhatsapp && !whatsapp) return apiError(c, "phone_invalid");
  await saveContact(c.get("db"), c.get("user").id, { wantsNews: body.wantsNews, whatsapp, birthday: body.birthday || null }, c.get("now")());
  return apiOk(c);
});
