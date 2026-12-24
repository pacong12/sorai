import { and, asc, eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { giftAccounts, pageEvents, pagePeople, pageStories } from "../../db/schema";

export type PersonRow = typeof pagePeople.$inferSelect;
export type EventRow = typeof pageEvents.$inferSelect;
export type GiftRow = typeof giftAccounts.$inferSelect;
export type StoryRow = typeof pageStories.$inferSelect;

export type PageContent = {
  people: PersonRow[];
  events: EventRow[];
  gifts: GiftRow[];
  stories: StoryRow[];
};

export async function loadPageContent(db: Db, pageId: number): Promise<PageContent> {
  const [people, events, gifts, stories] = await db.batch([
    db.select().from(pagePeople).where(eq(pagePeople.pageId, pageId)).orderBy(asc(pagePeople.sortOrder), asc(pagePeople.id)),
    db.select().from(pageEvents).where(eq(pageEvents.pageId, pageId)).orderBy(asc(pageEvents.startsAt), asc(pageEvents.id)),
    db.select().from(giftAccounts).where(eq(giftAccounts.pageId, pageId)).orderBy(asc(giftAccounts.sortOrder), asc(giftAccounts.id)),
    db.select().from(pageStories).where(eq(pageStories.pageId, pageId)).orderBy(asc(pageStories.sortOrder), asc(pageStories.id)),
  ]);
  return { people, events, gifts, stories };
}

export type NewPerson = Omit<typeof pagePeople.$inferInsert, "id">;
export type NewEvent = Omit<typeof pageEvents.$inferInsert, "id">;
export type NewGift = Omit<typeof giftAccounts.$inferInsert, "id">;
export type NewStory = Omit<typeof pageStories.$inferInsert, "id">;

export async function addPerson(db: Db, row: NewPerson): Promise<void> {
  await db.insert(pagePeople).values(row);
}

export async function addEvent(db: Db, row: NewEvent): Promise<void> {
  await db.insert(pageEvents).values(row);
}

export async function addGift(db: Db, row: NewGift): Promise<void> {
  await db.insert(giftAccounts).values(row);
}

export async function addStory(db: Db, row: NewStory): Promise<void> {
  await db.insert(pageStories).values(row);
}

const CONTENT_TABLES = {
  people: pagePeople,
  events: pageEvents,
  gifts: giftAccounts,
  stories: pageStories,
} as const;

export type ContentSection = keyof typeof CONTENT_TABLES;

export function isContentSection(value: string): value is ContentSection {
  return Object.hasOwn(CONTENT_TABLES, value);
}

export async function deleteContent(db: Db, section: ContentSection, pageId: number, rowId: number): Promise<void> {
  const table = CONTENT_TABLES[section];
  await db.delete(table).where(and(eq(table.id, rowId), eq(table.pageId, pageId)));
}
