import { and, asc, count, eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { giftAccounts, pageEvents, pageNumbers, pagePeople, pageStories } from "../../db/schema";

export type PersonRow = typeof pagePeople.$inferSelect;
export type EventRow = typeof pageEvents.$inferSelect;
export type GiftRow = typeof giftAccounts.$inferSelect;
export type StoryRow = typeof pageStories.$inferSelect;
export type NumberRow = typeof pageNumbers.$inferSelect;

export type PageContent = {
  people: PersonRow[];
  events: EventRow[];
  gifts: GiftRow[];
  stories: StoryRow[];
  numbers: NumberRow[];
};

export async function loadPageContent(db: Db, pageId: number): Promise<PageContent> {
  const [people, events, gifts, stories, numbers] = await db.batch([
    db.select().from(pagePeople).where(eq(pagePeople.pageId, pageId)).orderBy(asc(pagePeople.sortOrder), asc(pagePeople.id)),
    db.select().from(pageEvents).where(eq(pageEvents.pageId, pageId)).orderBy(asc(pageEvents.startsAt), asc(pageEvents.id)),
    db.select().from(giftAccounts).where(eq(giftAccounts.pageId, pageId)).orderBy(asc(giftAccounts.sortOrder), asc(giftAccounts.id)),
    db.select().from(pageStories).where(eq(pageStories.pageId, pageId)).orderBy(asc(pageStories.sortOrder), asc(pageStories.id)),
    db.select().from(pageNumbers).where(eq(pageNumbers.pageId, pageId)).orderBy(asc(pageNumbers.sortOrder), asc(pageNumbers.id)),
  ]);
  return { people, events, gifts, stories, numbers };
}

export type PersonValues = Omit<typeof pagePeople.$inferInsert, "id" | "pageId">;
export type EventValues = Omit<typeof pageEvents.$inferInsert, "id" | "pageId">;
export type GiftValues = Omit<typeof giftAccounts.$inferInsert, "id" | "pageId">;
export type StoryValues = Omit<typeof pageStories.$inferInsert, "id" | "pageId">;
export type NumberValues = Omit<typeof pageNumbers.$inferInsert, "id" | "pageId">;

/** Each save* inserts when rowId is null, otherwise updates that row of this page; false = no such row. */
export async function savePerson(db: Db, pageId: number, values: PersonValues, rowId: number | null): Promise<boolean> {
  if (rowId === null) return (await db.insert(pagePeople).values({ ...values, pageId })).success;
  const updated = await db.update(pagePeople).set(values).where(and(eq(pagePeople.id, rowId), eq(pagePeople.pageId, pageId))).returning({ id: pagePeople.id });
  return updated.length === 1;
}

export async function saveEvent(db: Db, pageId: number, values: EventValues, rowId: number | null): Promise<boolean> {
  if (rowId === null) return (await db.insert(pageEvents).values({ ...values, pageId })).success;
  const updated = await db.update(pageEvents).set(values).where(and(eq(pageEvents.id, rowId), eq(pageEvents.pageId, pageId))).returning({ id: pageEvents.id });
  return updated.length === 1;
}

export async function saveGift(db: Db, pageId: number, values: GiftValues, rowId: number | null): Promise<boolean> {
  if (rowId === null) return (await db.insert(giftAccounts).values({ ...values, pageId })).success;
  const updated = await db.update(giftAccounts).set(values).where(and(eq(giftAccounts.id, rowId), eq(giftAccounts.pageId, pageId))).returning({ id: giftAccounts.id });
  return updated.length === 1;
}

export async function saveStory(db: Db, pageId: number, values: StoryValues, rowId: number | null): Promise<boolean> {
  if (rowId === null) return (await db.insert(pageStories).values({ ...values, pageId })).success;
  const updated = await db.update(pageStories).set(values).where(and(eq(pageStories.id, rowId), eq(pageStories.pageId, pageId))).returning({ id: pageStories.id });
  return updated.length === 1;
}

export const countNumbers = async (db: Db, pageId: number): Promise<number> => (await db.select({ n: count() }).from(pageNumbers).where(eq(pageNumbers.pageId, pageId)).get())?.n ?? 0;

export async function saveNumber(db: Db, pageId: number, values: NumberValues, rowId: number | null): Promise<boolean> {
  if (rowId === null) return (await db.insert(pageNumbers).values({ ...values, pageId })).success;
  const updated = await db.update(pageNumbers).set(values).where(and(eq(pageNumbers.id, rowId), eq(pageNumbers.pageId, pageId))).returning({ id: pageNumbers.id });
  return updated.length === 1;
}

const CONTENT_TABLES = {
  people: pagePeople,
  events: pageEvents,
  gifts: giftAccounts,
  stories: pageStories,
  numbers: pageNumbers,
} as const;

export type ContentSection = keyof typeof CONTENT_TABLES;

export function isContentSection(value: string): value is ContentSection {
  return Object.hasOwn(CONTENT_TABLES, value);
}

export async function deleteContent(db: Db, section: ContentSection, pageId: number, rowId: number): Promise<void> {
  const table = CONTENT_TABLES[section];
  await db.delete(table).where(and(eq(table.id, rowId), eq(table.pageId, pageId)));
}

/** Private events only for the recipients invited to them; everyone else gets the open ones. */
export function visibleEvents(events: EventRow[], invitedIds: readonly number[]): EventRow[] {
  return events.filter((event) => !event.isPrivate || invitedIds.includes(event.id));
}

export async function listEventTimes(db: Db, pageId: number): Promise<Pick<EventRow, "startsAt" | "timezone">[]> {
  return db.select({ startsAt: pageEvents.startsAt, timezone: pageEvents.timezone }).from(pageEvents).where(eq(pageEvents.pageId, pageId));
}

export async function findEvent(db: Db, pageId: number, eventId: number): Promise<EventRow | undefined> {
  return db
    .select()
    .from(pageEvents)
    .where(and(eq(pageEvents.id, eventId), eq(pageEvents.pageId, pageId)))
    .get();
}
