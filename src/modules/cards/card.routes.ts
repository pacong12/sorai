import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { z } from "zod";
import { isLocalDateTime } from "../../domain/datetime";
import { lockAnswer, MAX_LOCK_ANSWER, MAX_LOCK_QUESTION } from "../../domain/card-lock";
import { isGoodSchedule } from "../../domain/schedule";
import { apiError, apiOk, parseJson } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import { countCardMails, MAILS_PER_CARD } from "./card-mail";
import { lockHashFor } from "./card-lock";
import { setLock, setOpening, setSignToken } from "./cards.repository";

const openingSchema = z.strictObject({ opensAt: z.string().refine(isLocalDateTime).nullable(), timezone: z.string().max(60), sendTo: z.preprocess((value) => (value === "" ? null : value), z.string().trim().toLowerCase().max(254).pipe(z.email()).nullable().default(null)) });
const signingSchema = z.strictObject({ on: z.boolean() });

/** Without an answer the card keeps the one it has, so the question alone can be reworded. */
const lockSchema = z.strictObject({ question: z.string().trim().max(MAX_LOCK_QUESTION), answer: z.string().trim().max(MAX_LOCK_ANSWER) });

const newToken = () => crypto.randomUUID().replaceAll("-", "").slice(0, 20);

export const cardRoutes = new Hono<PageEnv>();

const cardsOnly = createMiddleware<PageEnv>(async (c, next) => {
  if (c.get("page").kind !== "card") return c.notFound();
  await next();
});

/** T-092: when the card opens; null = as soon as it is published. T-097: and who gets the link by email then. */
cardRoutes.put("/opening", cardsOnly, async (c) => {
  const body = await parseJson(c, openingSchema);
  if (!body) return apiError(c, "invalid_input");
  const now = c.get("now")();
  const opening = body.opensAt === null ? { opensAt: null, opensZone: null, sendTo: null } : { opensAt: body.opensAt, opensZone: body.timezone, sendTo: body.sendTo };
  if (opening.opensAt !== null && !isGoodSchedule(opening, now)) return apiError(c, "opening_time");
  if (opening.sendTo) {
    // The email carries the sender's own name to someone who did not ask for it.
    if (!c.get("user").emailVerified) return apiError(c, "confirm_email_first");
    if ((await countCardMails(c.get("db"), c.get("page").id)) >= MAILS_PER_CARD) return apiError(c, "card_mail_limit");
  }
  await setOpening(c.get("db"), c.get("page"), opening, now);
  return apiOk(c);
});

/** T-111: the card opens for whoever knows the PIN or the answer. A new answer also locks out who had opened it before. */
cardRoutes.put("/lock", cardsOnly, async (c) => {
  const body = await parseJson(c, lockSchema);
  if (!body) return apiError(c, "invalid_input");
  const page = c.get("page");
  const answer = lockAnswer(body.answer);
  if (!answer && (body.answer !== "" || !page.lockHash)) return apiError(c, "lock_answer");
  const lockHash = answer ? await lockHashFor(answer, page.id, c.env.IP_HASH_SALT) : page.lockHash;
  await setLock(c.get("db"), page.id, { lockHash, lockQuestion: body.question || null }, c.get("now")());
  return apiOk(c);
});

cardRoutes.delete("/lock", cardsOnly, async (c) => {
  await setLock(c.get("db"), c.get("page").id, { lockHash: null, lockQuestion: null }, c.get("now")());
  return apiOk(c);
});

/** T-094: a link where others add their words. Closing it makes the old link useless; what they wrote stays. */
cardRoutes.put("/signing", cardsOnly, async (c) => {
  const body = await parseJson(c, signingSchema);
  if (!body) return apiError(c, "invalid_input");
  const page = c.get("page");
  if (body.on !== (page.signToken !== null)) await setSignToken(c.get("db"), page.id, body.on ? newToken() : null, c.get("now")());
  return apiOk(c);
});
