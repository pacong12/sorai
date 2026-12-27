import { eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pages } from "../../db/schema";
import { interactiveUntil } from "../../domain/page-rules";
import { opensInstant } from "../../domain/schedule";
import type { PageRow } from "../pages/pages.repository";

type Opening = Pick<PageRow, "opensAt" | "opensZone">;
type Delivery = Opening & Pick<PageRow, "sendTo">;

/** A card counts its days from when it opens, so one that is sent early is not archived early. */
export function cardUntil(opening: Opening, publishedAt: string): string {
  const opens = opensInstant(opening);
  return interactiveUntil("card", opens && opens > publishedAt ? opens : publishedAt, []);
}

export async function setOpening(db: Db, page: PageRow, opening: Delivery, now: string): Promise<void> {
  const expiry = page.status === "published" && page.publishedAt ? { expiresAt: cardUntil(opening, page.publishedAt) } : {};
  await db.update(pages).set({ ...opening, mailedAt: null, ...expiry, updatedAt: now }).where(eq(pages.id, page.id));
}

export async function setSignToken(db: Db, pageId: number, signToken: string | null, now: string): Promise<void> {
  await db.update(pages).set({ signToken, updatedAt: now }).where(eq(pages.id, pageId));
}

export async function setLock(db: Db, pageId: number, lock: Pick<PageRow, "lockHash" | "lockQuestion">, now: string): Promise<void> {
  await db.update(pages).set({ ...lock, updatedAt: now }).where(eq(pages.id, pageId));
}

export async function findPageBySignToken(db: Db, signToken: string): Promise<PageRow | undefined> {
  return db.select().from(pages).where(eq(pages.signToken, signToken)).get();
}
