import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { rsvps, wishes } from "../../db/schema";
import type { Sticker } from "../../domain/stickers";

export type Attendance = "yes" | "no" | "maybe";
export type WishRow = Pick<typeof wishes.$inferSelect, "id" | "name" | "message" | "sticker" | "isHidden" | "createdAt">;
export type RsvpRow = Pick<typeof rsvps.$inferSelect, "id" | "name" | "attendance" | "pax" | "foodNote" | "updatedAt" | "recipientId">;

export type RsvpInput = {
  pageId: number;
  recipientId: number | null;
  name: string;
  attendance: Attendance;
  pax: number;
  foodNote: string | null;
  now: string;
};

export async function saveRsvp(db: Db, input: RsvpInput): Promise<void> {
  const values = {
    pageId: input.pageId,
    recipientId: input.recipientId,
    name: input.name,
    attendance: input.attendance,
    pax: input.pax,
    foodNote: input.foodNote,
    createdAt: input.now,
    updatedAt: input.now,
  };
  if (input.recipientId === null) {
    await db.insert(rsvps).values(values);
    return;
  }
  await db
    .insert(rsvps)
    .values(values)
    .onConflictDoUpdate({
      target: rsvps.recipientId,
      targetWhere: sql`recipient_id IS NOT NULL`,
      set: { name: input.name, attendance: input.attendance, pax: input.pax, foodNote: input.foodNote, updatedAt: input.now },
    });
}

export type WishInput = { pageId: number; recipientId: number | null; name: string; message: string; sticker: Sticker | null; ipHash: string; now: string };

export async function addWish(db: Db, input: WishInput): Promise<void> {
  await db.insert(wishes).values({
    pageId: input.pageId,
    recipientId: input.recipientId,
    name: input.name,
    message: input.message,
    sticker: input.sticker,
    ipHash: input.ipHash,
    createdAt: input.now,
  });
}

export async function countWishesSince(db: Db, ipHash: string, since: string): Promise<number> {
  const row = await db
    .select({ n: count() })
    .from(wishes)
    .where(and(eq(wishes.ipHash, ipHash), gte(wishes.createdAt, since)))
    .get();
  return row?.n ?? 0;
}

const PUBLIC_WISH_LIMIT = 50;

export async function listWishes(db: Db, pageId: number, opts: { includeHidden: boolean }): Promise<WishRow[]> {
  const visibility = opts.includeHidden ? undefined : eq(wishes.isHidden, false);
  const query = db
    .select({ id: wishes.id, name: wishes.name, message: wishes.message, sticker: wishes.sticker, isHidden: wishes.isHidden, createdAt: wishes.createdAt })
    .from(wishes)
    .where(and(eq(wishes.pageId, pageId), visibility))
    .orderBy(desc(wishes.createdAt));
  return opts.includeHidden ? query : query.limit(PUBLIC_WISH_LIMIT);
}

export async function setWishHidden(db: Db, pageId: number, wishId: number, hidden: boolean): Promise<void> {
  await db
    .update(wishes)
    .set({ isHidden: hidden })
    .where(and(eq(wishes.id, wishId), eq(wishes.pageId, pageId)));
}

export async function listRsvps(db: Db, pageId: number): Promise<RsvpRow[]> {
  return db
    .select({
      id: rsvps.id,
      name: rsvps.name,
      attendance: rsvps.attendance,
      pax: rsvps.pax,
      foodNote: rsvps.foodNote,
      updatedAt: rsvps.updatedAt,
      recipientId: rsvps.recipientId,
    })
    .from(rsvps)
    .where(eq(rsvps.pageId, pageId))
    .orderBy(desc(rsvps.updatedAt));
}
