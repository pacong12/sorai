import { Hono } from "hono";
import { z } from "zod";
import { isPaidFor } from "../../domain/billing";
import { apiError, apiOk, parseJson } from "../../lib/http";
import { BASE_REGION } from "../../domain/regions";
import { loadCoverage } from "../payments/billing.repository";
import type { PageEnv } from "./page-access";
import { listTemplateChoices, setPageTemplate } from "./template.repository";

const templateSchema = z.strictObject({ templateId: z.number().int().positive() });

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
    if (!isPaidFor("theme", covered, prices)) return apiError(c, "template_unpaid");
  }
  await setPageTemplate(db, page.id, choice.id, c.get("now")());
  return apiOk(c);
});
