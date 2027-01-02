import { asc, count, eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pages, prices, templateOccasions, templates } from "../../db/schema";
import type { BillItem, PriceRow } from "../../domain/billing";
import type { PageKind } from "../../domain/occasions";
import type { CatalogTemplate } from "../../domain/catalog-rules";
import type { PageTheme, TemplateTier } from "../../domain/themes";
import { priceColumns } from "../payments/billing.repository";
import { auditInsert } from "./admin.repository";

const { code: _code, ...amounts } = priceColumns;

export async function updatePrice(db: Db, code: BillItem, after: PriceRow, actorUserId: string, now: string) {
  const before = await db.select(amounts).from(prices).where(eq(prices.code, code)).get();
  await db.batch([
    db.update(prices).set(after).where(eq(prices.code, code)),
    auditInsert(db, { actorUserId, action: "price.update", entityType: "price", entityId: code, meta: { before: before ?? null, after } }, now),
  ]);
}

export type CatalogTemplateRow = CatalogTemplate & { code: string; name: string; theme: PageTheme; sortOrder: number; /** Customers' pages that use it. */ pages: number };

export async function listCatalogTemplates(db: Db): Promise<CatalogTemplateRow[]> {
  const [rows, links, uses] = await Promise.all([
    db
      .select({ id: templates.id, code: templates.code, name: templates.name, kind: templates.kind, tier: templates.tier, theme: templates.theme, isActive: templates.isActive, sortOrder: templates.sortOrder })
      .from(templates)
      .orderBy(asc(templates.sortOrder), asc(templates.id))
      .all(),
    db.select({ templateId: templateOccasions.templateId, occasion: templateOccasions.occasion }).from(templateOccasions).all(),
    db.select({ templateId: pages.templateId, n: count() }).from(pages).groupBy(pages.templateId).all(),
  ]);
  const pagesOf = new Map(uses.map((use) => [use.templateId, use.n]));
  return rows.map((row) => ({ ...row, pages: pagesOf.get(row.id) ?? 0, occasions: links.filter((link) => link.templateId === row.id).map((link) => link.occasion) }));
}

export async function countPagesByOccasion(db: Db) {
  return db.select({ occasion: pages.occasion, pages: count() }).from(pages).groupBy(pages.occasion).all();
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

export type NewTemplate = TemplateChanges & { id: number; code: string; kind: PageKind };

export async function createTemplate(db: Db, template: NewTemplate, actorUserId: string, now: string) {
  const { occasions, ...columns } = template;
  await db.batch([
    db.insert(templates).values(columns),
    ...(occasions.length > 0 ? [db.insert(templateOccasions).values(occasions.map((occasion) => ({ templateId: template.id, occasion })))] : []),
    auditInsert(db, { actorUserId, action: "template.create", entityType: "template", entityId: String(template.id), meta: { after: template } }, now),
  ]);
}

/** Its occasions go with it; the foreign key from pages refuses a template that is in use. */
export async function deleteTemplate(db: Db, template: Pick<CatalogTemplateRow, "id" | "code" | "name">, actorUserId: string, now: string) {
  await db.batch([
    db.delete(templates).where(eq(templates.id, template.id)),
    auditInsert(db, { actorUserId, action: "template.delete", entityType: "template", entityId: String(template.id), meta: { code: template.code, name: template.name } }, now),
  ]);
}
