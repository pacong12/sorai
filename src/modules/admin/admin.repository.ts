import { and, count, desc, eq, isNull, like, or, sql } from "drizzle-orm";
import type { Db } from "../../db/client";
import { user } from "../../db/auth-schema";
import { auditLogs, musicTracks, orders, pageMembers, pages, plans, type AuditAction, type AuditEntityType, type PageStatus } from "../../db/schema";
import type { Currency } from "../../domain/regions";
import type { PlatformRole } from "../../domain/platform-roles";

/** Newest rows sent to the admin tables, which page and filter them in the browser; search covers everything. */
const LIST_LIMIT = 500;

export type AuditEntry = { actorUserId: string; action: AuditAction; entityType: AuditEntityType; entityId: string; meta?: Record<string, unknown> };

export function auditInsert(db: Db, entry: AuditEntry, now: string) {
  return db.insert(auditLogs).values({
    actorUserId: entry.actorUserId,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    metaJson: JSON.stringify(entry.meta ?? {}),
    createdAt: now,
  });
}

function containsPattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

const containsAny = (query: string, columns: Parameters<typeof like>[0][]) =>
  or(...columns.map((column) => sql`${column} LIKE ${containsPattern(query)} ESCAPE '\\'`));

const paidIn = (currency: Currency) =>
  sql<number>`(SELECT COALESCE(SUM(${orders.totalAmount}), 0) FROM ${orders} WHERE ${orders.pageId} = ${pages.id} AND ${orders.status} = 'paid' AND ${orders.currency} = ${currency})`;

export async function listAdminPages(db: Db, query: string) {
  return db
    .select({
      id: pages.id,
      slug: pages.slug,
      title: pages.title,
      occasion: pages.occasion,
      kind: pages.kind,
      status: pages.status,
      paid: { IDR: paidIn("IDR"), USD: paidIn("USD"), MYR: paidIn("MYR"), INR: paidIn("INR"), KRW: paidIn("KRW"), EUR: paidIn("EUR") } satisfies Record<Currency, unknown>,
      ownerEmail: user.email,
      suspendedReason: pages.suspendedReason,
      updatedAt: pages.updatedAt,
    })
    .from(pages)
    .leftJoin(pageMembers, and(eq(pageMembers.pageId, pages.id), eq(pageMembers.role, "owner")))
    .leftJoin(user, eq(user.id, pageMembers.userId))
    .where(query ? containsAny(query, [pages.slug, pages.title, user.email]) : undefined)
    .orderBy(desc(pages.updatedAt))
    .limit(LIST_LIMIT)
    .all();
}

export async function findPageStatus(db: Db, pageId: number): Promise<PageStatus | undefined> {
  return (await db.select({ status: pages.status }).from(pages).where(eq(pages.id, pageId)).get())?.status;
}

/** BR-06: the status change and its audit entry are written together or not at all. */
export async function changePageStatus(db: Db, pageId: number, status: PageStatus, reason: string | null, entry: AuditEntry, now: string) {
  await db.batch([
    db.update(pages).set({ status, suspendedReason: reason, updatedAt: now }).where(eq(pages.id, pageId)),
    auditInsert(db, entry, now),
  ]);
}

export async function listAdminUsers(db: Db, query: string) {
  const pageCount = db
    .select({ userId: pageMembers.userId, n: count().as("n") })
    .from(pageMembers)
    .where(eq(pageMembers.role, "owner"))
    .groupBy(pageMembers.userId)
    .as("page_count");
  return db
    .select({ id: user.id, name: user.name, email: user.email, platformRole: user.platformRole, createdAt: user.createdAt, pages: sql<number>`coalesce(${pageCount.n}, 0)` })
    .from(user)
    .leftJoin(pageCount, eq(pageCount.userId, user.id))
    .where(query ? containsAny(query, [user.email, user.name]) : undefined)
    .orderBy(desc(user.createdAt))
    .limit(LIST_LIMIT)
    .all();
}

export async function userExists(db: Db, userId: string): Promise<boolean> {
  return (await db.select({ id: user.id }).from(user).where(eq(user.id, userId)).get()) !== undefined;
}

export async function setUserRole(db: Db, userId: string, role: PlatformRole, entry: AuditEntry, now: string) {
  await db.batch([db.update(user).set({ platformRole: role, updatedAt: new Date(now) }).where(eq(user.id, userId)), auditInsert(db, entry, now)]);
}

export async function listAdminOrders(db: Db) {
  return db
    .select({
      publicId: orders.publicId,
      status: orders.status,
      totalAmount: orders.totalAmount,
      currency: orders.currency,
      provider: orders.provider,
      items: orders.items,
      planName: plans.name,
      invoiceNumber: orders.invoiceNumber,
      pageSlug: pages.slug,
      providerRef: orders.providerRef,
      expiresAt: orders.expiresAt,
      paidAt: orders.paidAt,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .innerJoin(plans, eq(plans.id, orders.planId))
    .leftJoin(pages, eq(pages.id, orders.pageId))
    .orderBy(desc(orders.createdAt))
    .limit(LIST_LIMIT)
    .all();
}

export async function listAuditLog(db: Db) {
  return db
    .select({ id: auditLogs.id, action: auditLogs.action, entityType: auditLogs.entityType, entityId: auditLogs.entityId, metaJson: auditLogs.metaJson, createdAt: auditLogs.createdAt, actorEmail: user.email })
    .from(auditLogs)
    .leftJoin(user, eq(user.id, auditLogs.actorUserId))
    .orderBy(desc(auditLogs.id))
    .limit(LIST_LIMIT)
    .all();
}

export async function listAllTracks(db: Db) {
  return db
    .select({ id: musicTracks.id, title: musicTracks.title, artist: musicTracks.artist, license: musicTracks.license, storageKey: musicTracks.storageKey, bytes: musicTracks.bytes, isActive: musicTracks.isActive })
    .from(musicTracks)
    .where(isNull(musicTracks.pageId))
    .orderBy(desc(musicTracks.id))
    .all();
}

export type NewTrack = { title: string; artist: string; license: string; storageKey: string; bytes: number };

export async function addTrack(db: Db, track: NewTrack, actorUserId: string, now: string) {
  await db.batch([
    db.insert(musicTracks).values({ ...track, createdAt: now }),
    auditInsert(db, { actorUserId, action: "music.add", entityType: "music", entityId: track.storageKey, meta: { title: track.title } }, now),
  ]);
}

export async function setTrackActive(db: Db, trackId: number, isActive: boolean, actorUserId: string, now: string): Promise<boolean> {
  const found = await db.select({ id: musicTracks.id }).from(musicTracks).where(eq(musicTracks.id, trackId)).get();
  if (!found) return false;
  await db.batch([
    db.update(musicTracks).set({ isActive }).where(eq(musicTracks.id, trackId)),
    auditInsert(db, { actorUserId, action: "music.toggle", entityType: "music", entityId: String(trackId), meta: { isActive } }, now),
  ]);
  return true;
}

