import { eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pages } from "../../db/schema";
import { interactiveUntil, nextStatus, publishBlockers, type PublishBlocker } from "../../domain/page-rules";
import { BASE_REGION } from "../../domain/regions";
import { err, ok, type Result } from "../../lib/result";
import { countDesigned } from "../design/design.repository";
import { cardUntil } from "../cards/cards.repository";
import { grantFreeItems, grantReachedBundle, loadBill } from "../payments/billing.repository";
import { loadPageContent, publishCounts, setStatus, type PageRow } from "./pages.repository";

export async function blockersOf(db: Db, page: PageRow): Promise<PublishBlocker[]> {
  const [counts, designed] = await Promise.all([publishCounts(db, page.id), page.format === "canvas" ? countDesigned(db, page.id) : null]);
  return publishBlockers({ kind: page.kind, peopleCount: counts.people, eventCount: counts.events, senderName: page.senderName, message: page.message, designed });
}

/** T-033: a page goes out complete and paid, whether the owner presses the button or their payment arrives. */
export async function publishPage(db: Db, page: PageRow, now: string): Promise<Result<void, PublishBlocker | "transition_denied" | "needs_payment">> {
  const target = nextStatus(page.status, "publish");
  if (!target) return err("transition_denied");
  const [blocker] = await blockersOf(db, page);
  if (blocker) return err(blocker);
  const bill = await loadBill(db, page, BASE_REGION);
  if (bill.totalAmount > 0) return err("needs_payment");
  await grantFreeItems(db, page, bill);
  const content = await loadPageContent(db, page.id);
  await setStatus(db, page.id, target, now, page.kind === "card" ? cardUntil(page, now) : interactiveUntil(page.kind, now, content.events.map((event) => event.startsAt)));
  return ok(undefined);
}

export async function publishAfterPayment(db: Db, pageId: number, now: string): Promise<void> {
  const find = () => db.select().from(pages).where(eq(pages.id, pageId)).get();
  const paidFor = await find();
  if (paidFor) await grantReachedBundle(db, paidFor);
  const page = await find();
  // Anything still missing leaves it a draft; the payment counts either way.
  if (page?.status === "draft") await publishPage(db, page, now);
}
