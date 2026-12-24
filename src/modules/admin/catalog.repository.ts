import { asc, eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { plans, templateOccasions, templates } from "../../db/schema";
import type { CatalogTemplate } from "../../domain/catalog-rules";
import type { PageTheme, TemplateTier } from "../../domain/themes";
import { auditInsert } from "./admin.repository";

const planColumns = {
  id: plans.id,
  code: plans.code,
  name: plans.name,
  kind: plans.kind,
  priceIdr: plans.priceIdr,
  maxRecipients: plans.maxRecipients,
  maxPhotos: plans.maxPhotos,
  hasWatermark: plans.hasWatermark,
  hasMusic: plans.hasMusic,
  hasCheckin: plans.hasCheckin,
  isActive: plans.isActive,
};

export type PlanChanges = {
  name: string;
  priceIdr: number;
  maxRecipients: number | null;
  maxPhotos: number;
  hasWatermark: boolean;
  hasMusic: boolean;
  hasCheckin: boolean;
  isActive: boolean;
};

export async function listCatalogPlans(db: Db) {
  return db.select(planColumns).from(plans).orderBy(asc(plans.priceIdr), asc(plans.id)).all();
}

export async function findCatalogPlan(db: Db, planId: number) {
  return db.select(planColumns).from(plans).where(eq(plans.id, planId)).get();
}

export async function updatePlan(db: Db, planId: number, changes: PlanChanges, actorUserId: string, now: string) {
  const before = await findCatalogPlan(db, planId);
  await db.batch([
    db.update(plans).set(changes).where(eq(plans.id, planId)),
    auditInsert(db, { actorUserId, action: "plan.update", entityType: "plan", entityId: String(planId), meta: { before, after: changes } }, now),
  ]);
}

export type CatalogTemplateRow = CatalogTemplate & { code: string; name: string; theme: PageTheme; sortOrder: number };

export async function listCatalogTemplates(db: Db): Promise<CatalogTemplateRow[]> {
  const [rows, links] = await Promise.all([
    db
      .select({ id: templates.id, code: templates.code, name: templates.name, kind: templates.kind, tier: templates.tier, theme: templates.theme, isActive: templates.isActive, sortOrder: templates.sortOrder })
      .from(templates)
      .orderBy(asc(templates.sortOrder), asc(templates.id))
      .all(),
    db.select({ templateId: templateOccasions.templateId, occasion: templateOccasions.occasion }).from(templateOccasions).all(),
  ]);
  return rows.map((row) => ({ ...row, occasions: links.filter((link) => link.templateId === row.id).map((link) => link.occasion) }));
}

export type TemplateChanges = { name: string; tier: TemplateTier; theme: PageTheme; isActive: boolean; sortOrder: number; occasions: string[] };

export async function updateTemplate(db: Db, templateId: number, changes: TemplateChanges, actorUserId: string, now: string) {
  const { occasions, ...columns } = changes;
  const links = occasions.map((occasion) => ({ templateId, occasion }));
  await db.batch([
    db.update(templates).set(columns).where(eq(templates.id, templateId)),
    db.delete(templateOccasions).where(eq(templateOccasions.templateId, templateId)),
    ...(links.length > 0 ? [db.insert(templateOccasions).values(links)] : []),
    auditInsert(db, { actorUserId, action: "template.update", entityType: "template", entityId: String(templateId), meta: { after: changes } }, now),
  ]);
}
