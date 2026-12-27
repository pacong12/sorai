import { and, count, eq, gte, lt, or } from "drizzle-orm";
import type { Db } from "../../db/client";
import { authAttempts } from "../../db/schema";

type Scope = (typeof authAttempts.$inferInsert)["scope"];
type Rule = { limit: number; windowMs: number };

const MINUTE = 60_000;
export const THROTTLE_RULES: Record<Scope, Rule> = {
  login_email: { limit: 10, windowMs: 15 * MINUTE },
  login_ip: { limit: 30, windowMs: 15 * MINUTE },
  register_ip: { limit: 5, windowMs: 60 * MINUTE },
  reset_email: { limit: 3, windowMs: 60 * MINUTE },
  reset_ip: { limit: 10, windowMs: 60 * MINUTE },
  verify_user: { limit: 3, windowMs: 60 * MINUTE },
  checkin_pin: { limit: 10, windowMs: 15 * MINUTE },
  checkin_page: { limit: 30, windowMs: 60 * MINUTE },
  card_lock: { limit: 10, windowMs: 15 * MINUTE },
  card_lock_page: { limit: 60, windowMs: 60 * MINUTE },
  discount_user: { limit: 10, windowMs: 60 * MINUTE },
  domain_user: { limit: 10, windowMs: 24 * 60 * MINUTE },
  stock_user: { limit: 60, windowMs: 60 * MINUTE },
  invite_user: { limit: 10, windowMs: 60 * MINUTE },
};

export type ThrottleKey = { scope: Scope; keyHash: string };

export async function isThrottled(db: Db, keys: ThrottleKey[], now: string): Promise<boolean> {
  const counts = await Promise.all(
    keys.map(async ({ scope, keyHash }) => {
      const since = new Date(Date.parse(now) - THROTTLE_RULES[scope].windowMs).toISOString();
      const row = await db
        .select({ n: count() })
        .from(authAttempts)
        .where(and(eq(authAttempts.scope, scope), eq(authAttempts.keyHash, keyHash), gte(authAttempts.createdAt, since)))
        .get();
      return (row?.n ?? 0) >= THROTTLE_RULES[scope].limit;
    }),
  );
  return counts.some(Boolean);
}

export async function recordAttempts(db: Db, keys: ThrottleKey[], now: string): Promise<void> {
  await db.insert(authAttempts).values(keys.map((key) => ({ ...key, createdAt: now })));
}

/** Each kind goes once its own window is over. */
export function purgeOldAttempts(db: Db, now: string) {
  const over = Object.entries(THROTTLE_RULES).map(([scope, { windowMs }]) => and(eq(authAttempts.scope, scope as Scope), lt(authAttempts.createdAt, new Date(Date.parse(now) - windowMs).toISOString())));
  return db.delete(authAttempts).where(or(...over));
}
