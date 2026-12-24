import { Hono } from "hono";
import { z } from "zod";
import { templateAllowed } from "../../domain/themes";
import { apiError, apiOk, parseJson } from "../../lib/http";
import type { PageEnv } from "./page-access";
import { findPlanCode, listTemplateChoices, setPageTemplate } from "./template.repository";

const templateSchema = z.strictObject({ templateId: z.number().int().positive() });

/** T-018: the owner picks any active template of the page's occasion that the page's plan includes. */
export const templateRoutes = new Hono<PageEnv>();

templateRoutes.put("/template", async (c) => {
  const page = c.get("page");
  const body = await parseJson(c, templateSchema);
  if (!body) return apiError(c, "invalid_input");
  const db = c.get("db");
  const [choices, planCode] = await Promise.all([listTemplateChoices(db, page.occasion), findPlanCode(db, page.planId)]);
  const choice = choices.find((template) => template.id === body.templateId);
  if (!choice) return c.notFound();
  if (!templateAllowed(choice.tier, planCode)) return apiError(c, "template_not_in_plan");
  await setPageTemplate(db, page.id, choice.id, c.get("now")());
  return apiOk(c);
});
