import { and, asc, desc, eq, isNotNull } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pages, templateOccasions, templates } from "../../db/schema";
import { occasionSpec } from "../../domain/occasions";
import type { PageTheme, TemplateTier } from "../../domain/themes";

export type TemplateChoice = { id: number; code: string; name: string; tier: TemplateTier; theme: PageTheme; /** Drawn with this occasion in mind. */ suits: boolean };

/** Every active template of the occasion's kind (T-030), the ones that suit it best first. */
export async function listTemplateChoices(db: Db, occasion: string): Promise<TemplateChoice[]> {
  const kind = occasionSpec(occasion)?.kind;
  if (!kind) return [];
  const suits = isNotNull(templateOccasions.occasion);
  const rows = await db
    .select({ id: templates.id, code: templates.code, name: templates.name, tier: templates.tier, theme: templates.theme, suitedOccasion: templateOccasions.occasion })
    .from(templates)
    .leftJoin(templateOccasions, and(eq(templateOccasions.templateId, templates.id), eq(templateOccasions.occasion, occasion)))
    .where(and(eq(templates.kind, kind), eq(templates.isActive, true)))
    .orderBy(desc(suits), asc(templates.sortOrder), asc(templates.id))
    .all();
  return rows.map(({ suitedOccasion, ...template }) => ({ ...template, suits: suitedOccasion !== null }));
}

/** Every active template with each occasion it was drawn for. */
export function listSuitedTemplates(db: Db): Promise<{ occasion: string; code: string }[]> {
  return db
    .select({ occasion: templateOccasions.occasion, code: templates.code })
    .from(templateOccasions)
    .innerJoin(templates, eq(templateOccasions.templateId, templates.id))
    .where(eq(templates.isActive, true))
    .orderBy(asc(templateOccasions.occasion), asc(templates.sortOrder), asc(templates.id))
    .all();
}

/** The template keeps styling a page even after an admin switches it off for new choices. */
export async function findTemplateTheme(db: Db, templateId: number): Promise<PageTheme> {
  const row = await db.select({ theme: templates.theme }).from(templates).where(eq(templates.id, templateId)).get();
  return row?.theme ?? "roses";
}

/** The theme of a template someone may look at for this occasion. */
export async function findOfferedTheme(db: Db, templateId: number, occasion: string): Promise<PageTheme | undefined> {
  return (await listTemplateChoices(db, occasion)).find((template) => template.id === templateId)?.theme;
}

export async function setPageTemplate(db: Db, pageId: number, templateId: number, tint: string, now: string) {
  await db.update(pages).set({ templateId, tint, updatedAt: now }).where(eq(pages.id, pageId));
}
