import { Hono } from "hono";
import { z } from "zod";
import { isLocalDate } from "../../domain/datetime";
import { DISCOUNT_CODE, endsAt, MAX_PERCENT, MIN_PERCENT, readCode, startsAt } from "../../domain/discounts";
import type { AppEnv } from "../../env";
import { apiError, apiOk, parseId, parseJson } from "../../lib/http";
import { requireSuperAdmin } from "../admin/require-super-admin";
import { codeTaken, createDiscount, deleteDiscount, listDiscounts, updateDiscount } from "./discounts.repository";

const localDay = z.string().refine(isLocalDate);
const values = {
  percent: z.number().int().min(MIN_PERCENT).max(MAX_PERCENT),
  firstDay: localDay,
  lastDay: localDay,
  maxUses: z.number().int().min(1).max(1_000_000).nullable(),
  isPublic: z.boolean(),
  isActive: z.boolean(),
};
const changeSchema = z.strictObject(values);
const newSchema = z.strictObject({ code: z.string().max(40).transform(readCode).pipe(z.string().regex(DISCOUNT_CODE)), ...values });

/** Without an end a crossed-out price would no longer be the normal price. */
const LONGEST_SALE_MS = 60 * 86_400_000;
type Problem = "discount_period" | "sale_too_long";
function problemOf(period: z.infer<typeof changeSchema>): Problem | null {
  if (period.lastDay < period.firstDay) return "discount_period";
  return period.isPublic && endsAt(period) - startsAt(period) > LONGEST_SALE_MS ? "sale_too_long" : null;
}

/** T-098: staff see the codes, only a super admin changes them. */
export const discountAdminRoutes = new Hono<AppEnv>();

discountAdminRoutes.get("/", async (c) => c.json({ discounts: await listDiscounts(c.get("db")) }));

discountAdminRoutes.post("/", requireSuperAdmin, async (c) => {
  const body = await parseJson(c, newSchema);
  if (!body) return apiError(c, "invalid_input");
  const problem = problemOf(body);
  if (problem) return apiError(c, problem);
  const db = c.get("db");
  if (await codeTaken(db, body.code)) return apiError(c, "discount_taken");
  await createDiscount(db, body, c.get("user").id, c.get("now")());
  return apiOk(c);
});

/** The code itself stays: people may have it in a message. */
discountAdminRoutes.put("/:id", requireSuperAdmin, async (c) => {
  const id = parseId(c.req.param("id"));
  const body = await parseJson(c, changeSchema);
  if (!body) return apiError(c, "invalid_input");
  const problem = problemOf(body);
  if (problem) return apiError(c, problem);
  const db = c.get("db");
  const before = (await listDiscounts(db)).find((discount) => discount.id === id);
  if (!before) return apiError(c, "not_found");
  await updateDiscount(db, before, body, c.get("user").id, c.get("now")());
  return apiOk(c);
});

/** One that was used stays for the bookkeeping; it can be switched off. */
discountAdminRoutes.delete("/:id", requireSuperAdmin, async (c) => {
  const id = parseId(c.req.param("id"));
  const db = c.get("db");
  const found = (await listDiscounts(db)).find((discount) => discount.id === id);
  if (!found) return apiError(c, "not_found");
  if (found.uses > 0) return apiError(c, "discount_used");
  await deleteDiscount(db, found, c.get("user").id, c.get("now")());
  return apiOk(c);
});
