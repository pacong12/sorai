import { Hono } from "hono";
import { z } from "zod";
import { kindsWithoutFreeTemplate, newTemplateKeys, occasionsFitKind } from "../../domain/catalog-rules";
import { isBillItem, priceRowAllowed } from "../../domain/billing";
import { PAGE_THEME_NAMES, TEMPLATE_TIERS } from "../../domain/themes";
import type { AppEnv } from "../../env";
import { parseId, parseJson } from "../../lib/http";
import { loadPriceTable } from "../payments/billing.repository";
import { NYECAN_MIN_AMOUNT } from "../payments/nyecan";
import { countPagesByOccasion, createTemplate, deleteTemplate, listCatalogTemplates, updatePrice, updateTemplate } from "./catalog.repository";
import { requireSuperAdmin } from "./require-super-admin";

/** The highest keep a page with every item and the most photos below the gateway's own maximum. */
const PRICE_BOUNDS = { IDR: { min: NYECAN_MIN_AMOUNT, max: 400_000 }, USD: { min: 1, max: 10_000 }, MYR: { min: 1, max: 40_000 }, INR: { min: 1, max: 1_000_000 }, KRW: { min: 1, max: 150_000 }, EUR: { min: 1, max: 10_000 } };

const amount = z.number().int().min(0);
const priceSchema = z.strictObject({ amountIdr: amount, usdMid: amount, usdHigh: amount, myr: amount, inr: amount, krw: amount, eur: amount });

const templateSchema = z.strictObject({
  name: z.string().trim().min(1).max(60),
  tier: z.enum(TEMPLATE_TIERS),
  theme: z.enum(PAGE_THEME_NAMES),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(999),
  occasions: z.array(z.string().max(40)).max(20),
});
const newTemplateSchema = templateSchema.extend({ kind: z.enum(["invitation", "card"]) });

/** Prices and templates (T-017, T-033): any staff member reads them, only a super admin changes them. */
export const catalogRoutes = new Hono<AppEnv>();

catalogRoutes.get("/prices", async (c) => c.json({ prices: await loadPriceTable(c.get("db")) }));

/** A new price counts for every bill from now on; paid orders keep the prices they were sold at. */
catalogRoutes.put("/prices/:code", requireSuperAdmin, async (c) => {
  const code = c.req.param("code");
  const body = await parseJson(c, priceSchema);
  if (!isBillItem(code)) return c.json({ error: "not_found" }, 404);
  if (!body) return c.json({ error: "invalid_input" }, 400);
  if (!priceRowAllowed(body, PRICE_BOUNDS)) return c.json({ error: "price_out_of_range" }, 422);
  await updatePrice(c.get("db"), code, body, c.get("user").id, c.get("now")());
  return c.json({ ok: true });
});

/** How many pages each occasion has; what an occasion contains is code (src/domain/occasion-content.ts). */
catalogRoutes.get("/occasions", async (c) => c.json({ occasions: await countPagesByOccasion(c.get("db")) }));

catalogRoutes.get("/templates", async (c) => c.json({ templates: await listCatalogTemplates(c.get("db")) }));

catalogRoutes.put("/templates/:id", requireSuperAdmin, async (c) => {
  const templateId = parseId(c.req.param("id"));
  const body = await parseJson(c, templateSchema);
  if (templateId === null || !body) return c.json({ error: "invalid_input" }, 400);
  const db = c.get("db");
  const all = await listCatalogTemplates(db);
  const current = all.find((template) => template.id === templateId);
  if (!current) return c.json({ error: "not_found" }, 404);
  const occasions = [...new Set(body.occasions)];
  if (!occasionsFitKind(current.kind, occasions)) return c.json({ error: "occasion_kind" }, 422);
  const next = all.map((template) => (template.id === templateId ? { ...template, tier: body.tier, isActive: body.isActive, occasions } : template));
  const missing = kindsWithoutFreeTemplate(next);
  if (missing.length > 0) return c.json({ error: "free_template_needed", kinds: missing }, 422);
  await updateTemplate(db, templateId, { ...body, occasions }, c.get("user").id, c.get("now")());
  return c.json({ ok: true });
});

/** The theme's drawing and animation come from code (src/domain/themes.ts); a template offers one under a name and price tier, for every occasion of its kind. */
catalogRoutes.post("/templates", requireSuperAdmin, async (c) => {
  const body = await parseJson(c, newTemplateSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);
  const occasions = [...new Set(body.occasions)];
  if (!occasionsFitKind(body.kind, occasions)) return c.json({ error: "occasion_kind" }, 422);
  const db = c.get("db");
  const keys = newTemplateKeys(body.kind, body.name, (await listCatalogTemplates(db)).map((template) => template.id));
  await createTemplate(db, { ...body, ...keys, occasions }, c.get("user").id, c.get("now")());
  return c.json({ id: keys.id }, 201);
});

catalogRoutes.delete("/templates/:id", requireSuperAdmin, async (c) => {
  const templateId = parseId(c.req.param("id"));
  const db = c.get("db");
  const all = await listCatalogTemplates(db);
  const current = all.find((template) => template.id === templateId);
  if (!current) return c.json({ error: "not_found" }, 404);
  if (current.pages > 0) return c.json({ error: "template_in_use" }, 409);
  const missing = kindsWithoutFreeTemplate(all.filter((template) => template !== current));
  if (missing.length > 0) return c.json({ error: "free_template_needed", kinds: missing }, 422);
  await deleteTemplate(db, current, c.get("user").id, c.get("now")());
  return c.json({ ok: true });
});
