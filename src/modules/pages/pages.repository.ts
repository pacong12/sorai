import type { NameFont } from "../../domain/name-fonts";
import { defaultGalleryLayout, type GalleryLayout } from "../../domain/gallery";
import { and, count, desc, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pageEvents, pageMembers, pagePeople, pages } from "../../db/schema";
import { type HideablePart, type OccasionDetails, wishesByDefault } from "../../domain/occasion-content";
import type { PageKind } from "../../domain/occasions";
import type { PageFormat } from "../../domain/page-formats";
import type { PageStatus } from "../../domain/page-rules";
import type { Locale } from "../../i18n/locales";
import { err, ok, type Result } from "../../lib/result";
import { loadPageContent } from "./page-content.repository";

export type PageRow = typeof pages.$inferSelect;
export type PageSummary = Pick<PageRow, "id" | "slug" | "kind" | "occasion" | "status" | "title" | "publishedAt" | "updatedAt">;

export const FREE_PLAN_ID = 1;

export type NewPage = {
  userId: string;
  slug: string;
  kind: PageKind;
  occasion: string;
  templateId: number;
  tint: string;
  format: PageFormat;
  locale: Locale;
  title: string;
  now: string;
};

export async function createPage(db: Db, input: NewPage): Promise<Result<number, "slug_taken">> {
  const taken = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, input.slug)).get();
  if (taken) return err("slug_taken");
  try {
    const [inserted] = await db.batch([
      db
        .insert(pages)
        .values({
          slug: input.slug,
          kind: input.kind,
          occasion: input.occasion,
          templateId: input.templateId,
          tint: input.tint,
          format: input.format,
          locale: input.locale,
          allowWishes: wishesByDefault(input.occasion),
          galleryLayout: defaultGalleryLayout(input.occasion),
          planId: FREE_PLAN_ID,
          title: input.title,
          createdAt: input.now,
          updatedAt: input.now,
        })
        .returning({ id: pages.id }),
      db.insert(pageMembers).select(
        db
          .select({
            pageId: pages.id,
            userId: sql<string>`${input.userId}`.as("user_id"),
            role: sql<"owner">`'owner'`.as("role"),
            createdAt: sql<string>`${input.now}`.as("created_at"),
          })
          .from(pages)
          .where(eq(pages.slug, input.slug)),
      ),
    ]);
    const id = inserted[0]?.id;
    return id === undefined ? err("slug_taken") : ok(id);
  } catch (error) {
    if (String(error).includes("UNIQUE constraint failed: pages.slug")) return err("slug_taken");
    throw error;
  }
}

export async function listPagesForUser(db: Db, userId: string): Promise<PageSummary[]> {
  return db
    .select({
      id: pages.id,
      slug: pages.slug,
      kind: pages.kind,
      occasion: pages.occasion,
      status: pages.status,
      title: pages.title,
      publishedAt: pages.publishedAt,
      updatedAt: pages.updatedAt,
    })
    .from(pages)
    .innerJoin(pageMembers, eq(pageMembers.pageId, pages.id))
    .where(eq(pageMembers.userId, userId))
    .orderBy(desc(pages.updatedAt));
}

/** Returns the page only when the user is a member; callers answer 404 otherwise. */
export async function findMemberPage(db: Db, userId: string, pageId: number): Promise<PageRow | undefined> {
  return (await findMembership(db, userId, pageId))?.page;
}

export type MemberRole = (typeof pageMembers.$inferSelect)["role"];

export async function findMembership(db: Db, userId: string, pageId: number): Promise<{ page: PageRow; role: MemberRole } | undefined> {
  return db
    .select({ page: pages, role: pageMembers.role })
    .from(pages)
    .innerJoin(pageMembers, and(eq(pageMembers.pageId, pages.id), eq(pageMembers.userId, userId)))
    .where(eq(pages.id, pageId))
    .get();
}

export async function findPageBySlug(db: Db, slug: string): Promise<PageRow | undefined> {
  return db.select().from(pages).where(eq(pages.slug, slug)).get();
}

export type PageDetails = Pick<PageRow, "title" | "senderName" | "message" | "openingText" | "closingText" | "locale">;

export async function updateDetails(
  db: Db,
  pageId: number,
  lockVersion: number,
  details: PageDetails & Partial<Pick<PageRow, "allowWishes">>,
  now: string,
): Promise<Result<void, "conflict">> {
  const updated = await db
    .update(pages)
    .set({ ...details, updatedAt: now, lockVersion: lockVersion + 1 })
    .where(and(eq(pages.id, pageId), eq(pages.lockVersion, lockVersion)))
    .returning({ id: pages.id });
  return updated.length === 1 ? ok(undefined) : err("conflict");
}

export async function setOccasionDetails(db: Db, pageId: number, details: OccasionDetails, now: string): Promise<void> {
  await db.update(pages).set({ details, updatedAt: now }).where(eq(pages.id, pageId));
}

export async function setParts(db: Db, pageId: number, hiddenParts: HideablePart[], allowWishes: boolean, now: string): Promise<void> {
  await db.update(pages).set({ hiddenParts, allowWishes, updatedAt: now }).where(eq(pages.id, pageId));
}

export async function setNameFont(db: Db, pageId: number, nameFont: NameFont, now: string): Promise<void> {
  await db.update(pages).set({ nameFont, updatedAt: now }).where(eq(pages.id, pageId));
}

export async function setYoutubeId(db: Db, pageId: number, youtubeId: string | null, now: string): Promise<void> {
  await db.update(pages).set({ youtubeId, updatedAt: now }).where(eq(pages.id, pageId));
}

export async function setGalleryLayout(db: Db, pageId: number, galleryLayout: GalleryLayout, now: string): Promise<void> {
  await db.update(pages).set({ galleryLayout, updatedAt: now }).where(eq(pages.id, pageId));
}

export async function setFormat(db: Db, pageId: number, format: PageFormat, now: string): Promise<void> {
  await db.update(pages).set({ format, updatedAt: now }).where(eq(pages.id, pageId));
}

export async function setStatus(db: Db, pageId: number, status: PageStatus, now: string, expiresAt?: string): Promise<void> {
  const publishFields = status === "published" ? { publishedAt: now, expiresAt: expiresAt ?? null } : {};
  await db
    .update(pages)
    .set({ status, updatedAt: now, ...publishFields })
    .where(eq(pages.id, pageId));
}

export async function publishCounts(db: Db, pageId: number): Promise<{ people: number; events: number }> {
  const [people, events] = await db.batch([
    db.select({ n: count() }).from(pagePeople).where(eq(pagePeople.pageId, pageId)),
    db.select({ n: count() }).from(pageEvents).where(eq(pageEvents.pageId, pageId)),
  ]);
  return { people: people[0]?.n ?? 0, events: events[0]?.n ?? 0 };
}

export { loadPageContent };
