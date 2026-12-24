import { Hono } from "hono";
import { z } from "zod";
import { templateAllowed } from "../../domain/themes";
import { parseForm, redirectWithMessage } from "../../lib/http";
import type { PageEnv } from "./page-access";
import { findPlanCode, listTemplateChoices, setPageTemplate } from "./template.repository";

const templateSchema = z.object({ templateId: z.coerce.number().int().positive() });

/** T-018: the owner picks any active template of the page's occasion that the page's plan includes. */
export const templateRoutes = new Hono<PageEnv>();

templateRoutes.post("/template", async (c) => {
  const page = c.get("page");
  const back = `/dashboard/p/${page.id}`;
  const form = await parseForm(c, templateSchema);
  if (!form) return redirectWithMessage(c, back, "invalid_input");
  const db = c.get("db");
  const [choices, planCode] = await Promise.all([listTemplateChoices(db, page.occasion), findPlanCode(db, page.planId)]);
  const choice = choices.find((template) => template.id === form.templateId);
  if (!choice) return c.notFound();
  if (!templateAllowed(choice.tier, planCode)) return redirectWithMessage(c, back, "template_not_in_plan", "#template");
  await setPageTemplate(db, page.id, choice.id, c.get("now")());
  return redirectWithMessage(c, back, "ok_saved", "#template");
});
