import { eq, getTableColumns, getTableName } from "drizzle-orm";
import type { SQLiteTable } from "drizzle-orm/sqlite-core";
import type { Db } from "../../db/client";
import { giftAccounts, pageDesignAssets, pageDesigns, pageEvents, pageNumbers, pagePeople, pages, pageStories } from "../../db/schema";
import { err, ok, type Result } from "../../lib/result";
import { FREE_PLAN_ID } from "./pages.repository";

// F-29: content is copied; recipients, RSVPs, wishes and payment state are not.
const COPIED_PAGE_COLUMNS = ["kind", "occasion", "template_id", "title", "sender_name", "message", "opening_text", "closing_text", "allow_wishes", "locale", "rsvp_deadline", "ask_food_note", "details", "format", "hidden_parts", "gallery_layout", "youtube_id", "name_font", "tint"];
const COPIED_CONTENT: SQLiteTable[] = [pagePeople, pageEvents, giftAccounts, pageStories, pageNumbers, pageDesigns, pageDesignAssets];

// Identifiers come from the schema, never from input; values are bound as parameters.
const quote = (name: string) => `"${name}"`;
const columnList = (names: string[]) => names.map(quote).join(", ");

function contentColumns(table: SQLiteTable): string[] {
  return Object.values(getTableColumns(table))
    .map((column) => column.name)
    .filter((name) => name !== "id" && name !== "page_id");
}

export type DuplicateInput = { slug: string; userId: string; now: string };

/** One D1 batch, so a half-copied page never exists. The copy starts as a free draft. */
export async function duplicatePage(db: Db, sourceId: number, input: DuplicateInput): Promise<Result<number, "slug_taken">> {
  const taken = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, input.slug)).get();
  if (taken) return err("slug_taken");
  const d1 = db.$client;
  const pageColumns = columnList(COPIED_PAGE_COLUMNS);
  const statements = [
    d1
      .prepare(
        `INSERT INTO pages (slug, plan_id, status, created_at, updated_at, ${pageColumns}) SELECT ?, ?, 'draft', ?, ?, ${pageColumns} FROM pages WHERE id = ?`,
      )
      .bind(input.slug, FREE_PLAN_ID, input.now, input.now, sourceId),
    d1
      .prepare("INSERT INTO page_members (page_id, user_id, role, created_at) SELECT id, ?, 'owner', ? FROM pages WHERE slug = ?")
      .bind(input.userId, input.now, input.slug),
    ...COPIED_CONTENT.map((table) => {
      const name = quote(getTableName(table));
      const list = columnList(contentColumns(table));
      return d1
        .prepare(`INSERT INTO ${name} (page_id, ${list}) SELECT (SELECT id FROM pages WHERE slug = ?), ${list} FROM ${name} WHERE page_id = ?`)
        .bind(input.slug, sourceId);
    }),
  ];
  try {
    await d1.batch(statements);
  } catch (error) {
    if (String(error).includes("UNIQUE constraint failed: pages.slug")) return err("slug_taken");
    throw error;
  }
  const copy = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, input.slug)).get();
  return copy ? ok(copy.id) : err("slug_taken");
}
