import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { lockAnswer } from "../../domain/card-lock";
import type { AppEnv } from "../../env";
import { issuePass, passValid } from "../../lib/page-pass";
import { saltedHash } from "../../lib/salted-hash";
import { isThrottled, recordAttempts, type ThrottleKey } from "../auth/auth-throttle";
import type { PageRow } from "../pages/pages.repository";

/** Long enough to come back to the card for a while without answering again. */
const PASS_HOURS = 30 * 24;
const cookieName = (pageId: number) => `card_${pageId}`;

export const lockHashFor = (answer: string, pageId: number, salt: string) => saltedHash(answer, `${salt}:card:${pageId}`);

/** T-111: the card asks for its answer first, and this visitor has not given it. */
export async function isLockedFor(c: Context<AppEnv>, page: PageRow): Promise<boolean> {
  if (page.kind !== "card" || !page.lockHash) return false;
  return !(await passValid(c.env.BETTER_AUTH_SECRET, page.id, page.lockHash, getCookie(c, cookieName(page.id)), c.get("now")()));
}

export async function tryAnswer(c: Context<AppEnv>, page: PageRow & { lockHash: string }, typed: string): Promise<"open" | "lock_wrong" | "lock_wait"> {
  const db = c.get("db");
  const now = c.get("now")();
  const salt = c.env.IP_HASH_SALT;
  const keys: ThrottleKey[] = [
    { scope: "card_lock", keyHash: await saltedHash(`${page.id}:${c.req.header("cf-connecting-ip") ?? "unknown"}`, salt) },
    { scope: "card_lock_page", keyHash: await saltedHash(String(page.id), salt) },
  ];
  if (await isThrottled(db, keys, now)) return "lock_wait";
  const answer = lockAnswer(typed);
  if (!answer || (await lockHashFor(answer, page.id, salt)) !== page.lockHash) {
    await recordAttempts(db, keys, now);
    return "lock_wrong";
  }
  const pass = await issuePass(c.env.BETTER_AUTH_SECRET, page.id, page.lockHash, now, PASS_HOURS);
  setCookie(c, cookieName(page.id), pass.value, { path: `/u/${page.slug}`, httpOnly: true, secure: c.env.BASE_URL.startsWith("https://"), sameSite: "Lax", maxAge: pass.maxAge });
  return "open";
}
