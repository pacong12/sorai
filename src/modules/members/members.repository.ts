import { and, asc, desc, eq, gt, lte } from "drizzle-orm";
import type { Db } from "../../db/client";
import { pageInvites, pageMembers, pages, user } from "../../db/schema";
import { err, ok, type Result } from "../../lib/result";

const INVITE_DAYS = 14;
const DAY_MS = 86_400_000;
/** The owner, and those who help: members and open invitations together. */
export const MAX_MEMBERS = 6;

export async function listMembers(db: Db, pageId: number) {
  return db
    .select({ userId: pageMembers.userId, name: user.name, email: user.email, role: pageMembers.role })
    .from(pageMembers)
    .innerJoin(user, eq(user.id, pageMembers.userId))
    .where(eq(pageMembers.pageId, pageId))
    .orderBy(desc(eq(pageMembers.role, "owner")), asc(pageMembers.createdAt));
}

const isOpen = (now: string) => gt(pageInvites.expiresAt, now);

export const listInvites = (db: Db, pageId: number, now: string) =>
  db.select({ id: pageInvites.id, email: pageInvites.email }).from(pageInvites).where(and(eq(pageInvites.pageId, pageId), isOpen(now))).orderBy(asc(pageInvites.id)).all();

type NewInvite = { pageId: number; email: string; invitedBy: string; now: string };

/** A second invitation to the same address takes the place of the first. */
export async function addInvite(db: Db, { pageId, email, invitedBy, now }: NewInvite): Promise<Result<number, "already_member" | "member_limit">> {
  const [members, invites] = await Promise.all([listMembers(db, pageId), listInvites(db, pageId, now)]);
  if (members.some((member) => member.email.toLowerCase() === email)) return err("already_member");
  if (members.length + invites.filter((invite) => invite.email !== email).length >= MAX_MEMBERS) return err("member_limit");
  const token = crypto.randomUUID().replaceAll("-", "");
  const [, added] = await db.batch([
    db.delete(pageInvites).where(and(eq(pageInvites.pageId, pageId), eq(pageInvites.email, email))),
    db.insert(pageInvites).values({ pageId, email, invitedBy, token, createdAt: now, expiresAt: new Date(Date.parse(now) + INVITE_DAYS * DAY_MS).toISOString() }).returning({ id: pageInvites.id }),
  ]);
  const id = added[0]?.id;
  if (id === undefined) throw new Error("the invitation was not saved");
  return ok(id);
}

export async function deleteInvite(db: Db, pageId: number, id: number): Promise<boolean> {
  return (await db.delete(pageInvites).where(and(eq(pageInvites.id, id), eq(pageInvites.pageId, pageId))).returning({ id: pageInvites.id })).length > 0;
}

/** Never the owner: a page without one could not be paid for. */
export async function removeMember(db: Db, pageId: number, userId: string): Promise<boolean> {
  return (await db.delete(pageMembers).where(and(eq(pageMembers.pageId, pageId), eq(pageMembers.userId, userId), eq(pageMembers.role, "collaborator"))).returning({ userId: pageMembers.userId })).length > 0;
}

/** What the invited person sees before they say yes; also for the email. */
export async function findInvite(db: Db, by: { token: string } | { id: number }, now: string) {
  return db
    .select({ id: pageInvites.id, pageId: pageInvites.pageId, email: pageInvites.email, token: pageInvites.token, invitedBy: user.name, title: pages.title, slug: pages.slug, occasion: pages.occasion })
    .from(pageInvites)
    .innerJoin(pages, eq(pages.id, pageInvites.pageId))
    .innerJoin(user, eq(user.id, pageInvites.invitedBy))
    .where(and("token" in by ? eq(pageInvites.token, by.token) : eq(pageInvites.id, by.id), isOpen(now)))
    .get();
}

/** The link works once. */
export async function acceptInvite(db: Db, invite: { id: number; pageId: number }, userId: string, now: string): Promise<void> {
  await db.batch([db.insert(pageMembers).values({ pageId: invite.pageId, userId, role: "collaborator", createdAt: now }).onConflictDoNothing(), db.delete(pageInvites).where(eq(pageInvites.id, invite.id))]);
}

/** The address of someone who never answered is not kept. */
export const forgetInvites = (db: Db, now: string) => db.delete(pageInvites).where(lte(pageInvites.expiresAt, now));
