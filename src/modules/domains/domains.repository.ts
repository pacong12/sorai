import { and, asc, eq, gt, isNotNull, ne, or } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pageDomains, pages } from "../../db/schema";
import { err, ok, type Result } from "../../lib/result";
import { domainPaid } from "../payments/billing.repository";
import type { PageRow } from "../pages/pages.repository";
import type { Domains } from "./cloudflare-domains";

export type DomainRow = typeof pageDomains.$inferSelect;
/** One run of the job; what is left waits for the next. */
const MAX_CHECKED = 20;
/** A domain that was never pointed at us is asked about for this long. */
const CHECK_DAYS = 30;
const DAY_MS = 86_400_000;

export const pageDomain = async (db: Db, pageId: number): Promise<DomainRow | null> => (await db.select().from(pageDomains).where(eq(pageDomains.pageId, pageId)).get()) ?? null;

/** The page's own domain once it works, otherwise null. */
export async function liveHostname(db: Db, pageId: number): Promise<string | null> {
  const row = await db.select({ hostname: pageDomains.hostname }).from(pageDomains).where(and(eq(pageDomains.pageId, pageId), eq(pageDomains.state, "active"))).get();
  return row?.hostname ?? null;
}

export const findPageByHostname = async (db: Db, hostname: string): Promise<PageRow | undefined> => (await db.select({ page: pages }).from(pageDomains).innerJoin(pages, eq(pages.id, pageDomains.pageId)).where(and(eq(pageDomains.hostname, hostname), isNotNull(pageDomains.remoteId))).get())?.page;

/** Only a domain that was paid for is kept from others, so nobody can block one by typing it in. */
export async function setDomain(db: Db, domains: Domains, pageId: number, hostname: string, now: string): Promise<Result<true, "domain_taken" | "domain_failed">> {
  const [current, other] = await Promise.all([pageDomain(db, pageId), db.select().from(pageDomains).where(and(eq(pageDomains.hostname, hostname), ne(pageDomains.pageId, pageId))).get()]);
  if (current?.hostname === hostname) return ok(true);
  if (other?.remoteId) return err("domain_taken");
  if (current?.remoteId && !(await domains.remove(current.remoteId))) return err("domain_failed");
  await db.batch([
    db.delete(pageDomains).where(or(eq(pageDomains.hostname, hostname), eq(pageDomains.pageId, pageId))),
    db.insert(pageDomains).values({ pageId, hostname, createdAt: now }),
  ]);
  return ok(true);
}

export async function removeDomain(db: Db, domains: Domains, pageId: number): Promise<"removed" | "not_found" | "domain_failed"> {
  const current = await pageDomain(db, pageId);
  if (!current) return "not_found";
  if (current.remoteId && !(await domains.remove(current.remoteId))) return "domain_failed";
  await db.delete(pageDomains).where(eq(pageDomains.pageId, pageId));
  return "removed";
}

/** Registers the domain once it is paid for and the page is out, and asks how far it is until it works. */
export async function advanceDomain(db: Db, domains: Domains, page: PageRow, row: DomainRow): Promise<DomainRow> {
  if (row.state === "active" || page.status !== "published" || !(await domainPaid(db, page))) return row;
  const remote = row.remoteId ? await domains.check(row.remoteId) : await domains.add(row.hostname);
  if (!remote || (remote.id === row.remoteId && remote.state === row.state)) return row;
  await db.update(pageDomains).set({ remoteId: remote.id, state: remote.state }).where(and(eq(pageDomains.pageId, page.id), eq(pageDomains.hostname, row.hostname)));
  return { ...row, remoteId: remote.id, state: remote.state };
}

/** Every quarter of an hour, so a domain starts to work without its owner coming back to look. */
export async function advanceDomains(db: Db, domains: Domains, now: string): Promise<void> {
  const since = new Date(Date.parse(now) - CHECK_DAYS * DAY_MS).toISOString();
  const rows = await db
    .select({ domain: pageDomains, page: pages })
    .from(pageDomains)
    .innerJoin(pages, eq(pages.id, pageDomains.pageId))
    .where(and(eq(pageDomains.state, "waiting"), eq(pages.status, "published"), gt(pageDomains.createdAt, since)))
    .orderBy(asc(pageDomains.checkedAt))
    .limit(MAX_CHECKED);
  for (const { domain, page } of rows) {
    await db.update(pageDomains).set({ checkedAt: now }).where(eq(pageDomains.pageId, page.id));
    await advanceDomain(db, domains, page, domain);
  }
}
