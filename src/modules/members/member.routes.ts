import { type Context, Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { apiError, apiOk, parseId, parseJson } from "../../lib/http";
import { saltedHash } from "../../lib/salted-hash";
import { isThrottled, recordAttempts, type ThrottleKey } from "../auth/auth-throttle";
import { queueEmail } from "../notifications/notifications.repository";
import { sendEmailsSoon } from "../notifications/send-soon";
import { ownerOnly, type PageEnv } from "../pages/page-access";
import { acceptInvite, addInvite, deleteInvite, findInvite, listInvites, listMembers, removeMember } from "./members.repository";

const inviteSchema = z.strictObject({ email: z.string().trim().toLowerCase().max(254).pipe(z.email()) });

/** T-114: who works on a page together. */
export const memberRoutes = new Hono<PageEnv>();

memberRoutes.get("/members", async (c) => {
  const db = c.get("db");
  const pageId = c.get("page").id;
  const isOwner = c.get("role") === "owner";
  const [members, invites] = await Promise.all([listMembers(db, pageId), isOwner ? listInvites(db, pageId, c.get("now")()) : []]);
  return c.json({ members: members.map((member) => ({ ...member, isMe: member.userId === c.get("user").id })), invites });
});

memberRoutes.post("/members/invites", ownerOnly, async (c) => {
  const body = await parseJson(c, inviteSchema);
  if (!body) return apiError(c, "invalid_input");
  const user = c.get("user");
  // The email carries the owner's name to someone who did not ask for it.
  if (!user.emailVerified) return apiError(c, "invite_confirm_email");
  const db = c.get("db");
  const now = c.get("now")();
  const keys: ThrottleKey[] = [{ scope: "invite_user", keyHash: await saltedHash(user.id, c.env.IP_HASH_SALT) }];
  if (await isThrottled(db, keys, now)) return apiError(c, "invite_limit");
  const pageId = c.get("page").id;
  const added = await addInvite(db, { pageId, email: body.email, invitedBy: user.id, now });
  if (!added.ok) return apiError(c, added.error);
  await recordAttempts(db, keys, now);
  await queueEmail(db, { kind: "invite", dedupeKey: `invite:${added.value}:${now}`, userId: user.id, pageId }, now);
  await sendEmailsSoon(c);
  return apiOk(c);
});

memberRoutes.delete("/members/invites/:inviteId{[0-9]+}", ownerOnly, async (c) => {
  const id = parseId(c.req.param("inviteId"));
  return id !== null && (await deleteInvite(c.get("db"), c.get("page").id, id)) ? apiOk(c) : c.notFound();
});

/** The owner lets someone go, or someone leaves. */
memberRoutes.delete("/members/:userId", async (c) => {
  const userId = c.req.param("userId");
  if (c.get("role") !== "owner" && userId !== c.get("user").id) return apiError(c, "owner_only");
  return (await removeMember(c.get("db"), c.get("page").id, userId)) ? apiOk(c) : c.notFound();
});

const TOKEN = "/:token{[0-9a-f]{32}}";

/** A link that was passed on opens nothing for someone else. */
const isFor = (c: Context<AppEnv>, { email }: { email: string }) => c.get("user").email.toLowerCase() === email;

/** The other side: the person with the invited address, once signed in. */
export const inviteRoutes = new Hono<AppEnv>();

inviteRoutes.get(TOKEN, async (c) => {
  const invite = await findInvite(c.get("db"), { token: c.req.param("token") }, c.get("now")());
  return invite && isFor(c, invite) ? c.json({ invitedBy: invite.invitedBy, title: invite.title || invite.slug, occasion: invite.occasion }) : apiError(c, "invite_invalid");
});

inviteRoutes.post(TOKEN, async (c) => {
  const db = c.get("db");
  const invite = await findInvite(db, { token: c.req.param("token") }, c.get("now")());
  if (!invite || !isFor(c, invite)) return apiError(c, "invite_invalid");
  await acceptInvite(db, invite, c.get("user").id, c.get("now")());
  return c.json({ pageId: invite.pageId });
});
