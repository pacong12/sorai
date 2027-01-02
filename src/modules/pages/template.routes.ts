import { Hono } from "hono";
import { z } from "zod";
import { isPaidFor, themeItems } from "../../domain/billing";
import { apiError, apiOk, parseJson } from "../../lib/http";
import { tintOf } from "../../domain/theme-tints";
import { BASE_REGION } from "../../domain/regions";
import { loadCoverage } from "../payments/billing.repository";
import type { PageEnv } from "./page-access";
import { listTemplateChoices, setPageTemplate } from "./template.repository";

const templateSchema = z.strictObject({ templateId: z.number().int().positive(), /** One of the theme's colors. */ tint: z.string().max(20).default("") });

/** T-018: the owner picks any active template of the page's kind; a premium one is billed before the page goes out (T-033). */
export const templateRoutes = new Hono<PageEnv>();

templateRoutes.put("/template", async (c) => {
  const page = c.get("page");
  const body = await parseJson(c, templateSchema);
  if (!body) return apiError(c, "invalid_input");
  const db = c.get("db");
  const choice = (await listTemplateChoices(db, page.occasion)).find((template) => template.id === body.templateId);
  if (!choice) return c.notFound();
  // Guests already see this page, and it cannot show them a look that is not paid for.
  if (page.status !== "draft" && choice.tier !== "free") {
    const { covered, prices } = await loadCoverage(db, page, BASE_REGION);
    const needs = themeItems(choice);
    if ((["theme", "theme3d"] as const).some((item) => needs[item] > 0 && !isPaidFor(item, covered, prices))) return apiError(c, "template_unpaid");
  }
  await setPageTemplate(db, page.id, choice.id, tintOf(choice.theme, body.tint) ?? "", c.get("now")());
  return apiOk(c);
});
