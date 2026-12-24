import { Hono } from "hono";
import { z } from "zod";
import { occasionsFitKind, planProblem, uncoveredOccasions } from "../../domain/catalog-rules";
import { PAGE_THEME_NAMES, TEMPLATE_TIERS } from "../../domain/themes";
import type { AppEnv } from "../../env";
import { parseId, parseJson } from "../../lib/http";
import { NYECAN_MAX_AMOUNT, NYECAN_MIN_AMOUNT } from "../payments/nyecan";
import { findCatalogPlan, listCatalogPlans, listCatalogTemplates, updatePlan, updateTemplate } from "./catalog.repository";
import { requireSuperAdmin } from "./require-super-admin";

const MAX_RECIPIENTS = 100_000;
const MAX_PHOTOS = 50;

const planSchema = z.strictObject({
  name: z.string().trim().min(1).max(60),
  priceIdr: z.number().int().min(0),
  maxRecipients: z.number().int().min(1).max(MAX_RECIPIENTS).nullable(),
  maxPhotos: z.number().int().min(0).max(MAX_PHOTOS),
  hasWatermark: z.boolean(),
  hasMusic: z.boolean(),
  hasCheckin: z.boolean(),
  isActive: z.boolean(),
});

const templateSchema = z.strictObject({
  name: z.string().trim().min(1).max(60),
  tier: z.enum(TEMPLATE_TIERS),
  theme: z.enum(PAGE_THEME_NAMES),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(999),
  occasions: z.array(z.string().max(40)).max(20),
});

/** Plans and templates (T-017): any staff member reads them, only a super admin changes them. */
export const catalogRoutes = new Hono<AppEnv>();

catalogRoutes.get("/plans", async (c) => c.json({ plans: await listCatalogPlans(c.get("db")) }));

catalogRoutes.put("/plans/:id", requireSuperAdmin, async (c) => {
  const planId = parseId(c.req.param("id"));
  const body = await parseJson(c, planSchema);
  if (planId === null || !body) return c.json({ error: "invalid_input" }, 400);
  const db = c.get("db");
  const current = await findCatalogPlan(db, planId);
  if (!current) return c.json({ error: "not_found" }, 404);
  const problem = planProblem({ isFree: current.code === "free", priceIdr: body.priceIdr, isActive: body.isActive }, { min: NYECAN_MIN_AMOUNT, max: NYECAN_MAX_AMOUNT });
  if (problem) return c.json({ error: problem }, 422);
  await updatePlan(db, planId, body, c.get("user").id, c.get("now")());
  return c.json({ plan: await findCatalogPlan(db, planId) });
});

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
  const uncovered = uncoveredOccasions(next);
  if (uncovered.length > 0) return c.json({ error: "occasion_uncovered", occasions: uncovered }, 422);
  await updateTemplate(db, templateId, { ...body, occasions }, c.get("user").id, c.get("now")());
  return c.json({ ok: true });
});
