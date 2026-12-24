import { and, asc, eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pages, plans, templateOccasions, templates } from "../../db/schema";
import type { PageTheme, TemplateTier } from "../../domain/themes";

export type TemplateChoice = { id: number; name: string; tier: TemplateTier; theme: PageTheme };

export async function listTemplateChoices(db: Db, occasion: string): Promise<TemplateChoice[]> {
  return db
    .select({ id: templates.id, name: templates.name, tier: templates.tier, theme: templates.theme })
    .from(templates)
    .innerJoin(templateOccasions, eq(templateOccasions.templateId, templates.id))
    .where(and(eq(templateOccasions.occasion, occasion), eq(templates.isActive, true)))
    .orderBy(asc(templates.sortOrder), asc(templates.id))
    .all();
}

/** The template keeps styling a page even after an admin switches it off for new choices. */
export async function findTemplateTheme(db: Db, templateId: number): Promise<PageTheme> {
  const row = await db.select({ theme: templates.theme }).from(templates).where(eq(templates.id, templateId)).get();
  return row?.theme ?? "brand";
}

/** The theme of a template someone may look at for this occasion, whatever their plan is. */
export async function findOfferedTheme(db: Db, templateId: number, occasion: string): Promise<PageTheme | undefined> {
  return (await listTemplateChoices(db, occasion)).find((template) => template.id === templateId)?.theme;
}

export async function findPlanCode(db: Db, planId: number): Promise<string> {
  const row = await db.select({ code: plans.code }).from(plans).where(eq(plans.id, planId)).get();
  return row?.code ?? "free";
}

export async function setPageTemplate(db: Db, pageId: number, templateId: number, now: string) {
  await db.update(pages).set({ templateId, updatedAt: now }).where(eq(pages.id, pageId));
}
