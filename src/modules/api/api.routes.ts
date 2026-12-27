import { Hono } from "hono";
import { z } from "zod";
import { requireApiUser, requireSameOrigin, requireStaff } from "../../auth/api-middleware";
import { authFor } from "../../auth/auth";
import { PAGE_FORMATS } from "../../domain/page-formats";
import type { AppEnv } from "../../env";
import { parseJson } from "../../lib/http";
import { saltedHash } from "../../lib/salted-hash";
import { adminRoutes } from "../admin/admin.routes";
import { isThrottled, recordAttempts, type ThrottleKey } from "../auth/auth-throttle";
import { listDesigns } from "../design/design.repository";
import { assetRoutes } from "../design/design.routes";
import { contactRoutes } from "../contacts/contact.routes";
import { createPageForUser } from "../pages/create-page";
import { pageApiRoutes } from "../pages/page-api.routes";
import { listPagesForUser } from "../pages/pages.repository";
import { loadOffer } from "../discounts/discounts.repository";
import { findReceipt, listUserOrders } from "../payments/payments.repository";
import { orderView, receiptView } from "../payments/payments.routes";
import { visitorRegion } from "../payments/visitor-region";
import { resolveSiteLocale } from "../marketing/site-locale";
import { queueEmail, rememberLocale } from "../notifications/notifications.repository";
import { stockRoutes } from "../stock/stock.routes";
import { inviteRoutes } from "../members/member.routes";
import { noticesRoutes } from "../notifications/notices.routes";
import { sendEmailsSoon } from "../notifications/send-soon";
import { plannerRoutes } from "../planner/planner.routes";
import { reviewRoutes } from "../reviews/review.routes";
import { listTemplateChoices } from "../pages/template.repository";

const newPageSchema = z.strictObject({ occasion: z.string().max(40), slug: z.string().max(60), format: z.enum(PAGE_FORMATS).optional(), templateId: z.number().int().positive().optional(), tint: z.string().max(20).optional() });
const passwordSchema = z.strictObject({ currentPassword: z.string().min(1).max(200), newPassword: z.string().min(8).max(200) });

export const apiRoutes = new Hono<AppEnv>();
apiRoutes.use("*", requireSameOrigin, requireApiUser);

apiRoutes.get("/session", async (c) => {
  const { id, name, email, emailVerified, platformRole } = c.get("user");
  await rememberLocale(c.get("db"), id, resolveSiteLocale(c));
  return c.json({ user: { id, name, email, emailVerified, platformRole } });
});

apiRoutes.get("/pages", async (c) => c.json({ pages: await listPagesForUser(c.get("db"), c.get("user").id) }));

/** T-103: the cards this user drew. */
apiRoutes.get("/designs", async (c) => c.json({ designs: await listDesigns(c.get("db"), c.get("user").id) }));

/** Every payment of the signed-in user, over all their pages. */
apiRoutes.get("/payments", async (c) => {
  const now = c.get("now")();
  const found = await listUserOrders(c.get("db"), c.get("user").id);
  return c.json({ orders: found.map(({ order, pageTitle, pageSlug }) => ({ ...orderView(order, now), pageId: order.pageId, pageTitle: pageTitle || pageSlug })) });
});

/** The buyer keeps the receipt after deleting the page. */
apiRoutes.get("/payments/:publicId/receipt", async (c) => {
  const receipt = receiptView(await findReceipt(c.get("db"), { userId: c.get("user").id }, c.req.param("publicId")));
  return receipt ? c.json(receipt) : c.json({ error: "not_found" }, 404);
});

apiRoutes.route("/notices", noticesRoutes);
apiRoutes.route("/planners", plannerRoutes);

/** What a page of this occasion can look like, before the page exists. */
apiRoutes.get("/templates/:occasion", async (c) => {
  const [templates, { prices }] = await Promise.all([listTemplateChoices(c.get("db"), c.req.param("occasion")), loadOffer(c.get("db"), visitorRegion(c), c.get("now")())]);
  return c.json({ templates, prices });
});

apiRoutes.post("/pages", async (c) => {
  const body = await parseJson(c, newPageSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);
  const created = await createPageForUser(c.get("db"), { userId: c.get("user").id, locale: resolveSiteLocale(c), ...body, now: c.get("now")() });
  if (!created.ok) return c.json({ error: created.error }, created.error === "slug_taken" ? 409 : 422);
  return c.json({ id: created.value }, 201);
});

apiRoutes.route("/pages/:id{[0-9]+}", pageApiRoutes);

apiRoutes.route("/invites", inviteRoutes);
apiRoutes.route("/assets", assetRoutes);
apiRoutes.route("/stock", stockRoutes);
apiRoutes.route("/account/contact", contactRoutes);
apiRoutes.route("/account/review", reviewRoutes);

apiRoutes.post("/account/password", async (c) => {
  const body = await parseJson(c, passwordSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);
  const db = c.get("db");
  const now = c.get("now")();
  const user = c.get("user");
  // Shares the login lock: a stolen session must not allow unlimited guesses at the current password.
  const keys: ThrottleKey[] = [{ scope: "login_email", keyHash: await saltedHash(user.email, c.env.IP_HASH_SALT) }];
  if (await isThrottled(db, keys, now)) return c.json({ error: "login_locked" }, 429);
  const response = await authFor(c).api.changePassword({
    body: { currentPassword: body.currentPassword, newPassword: body.newPassword, revokeOtherSessions: true },
    headers: c.req.raw.headers,
    asResponse: true,
  });
  if (!response.ok) {
    await recordAttempts(db, keys, now);
    return c.json({ error: "invalid_credentials" }, 400);
  }
  await queueEmail(db, { kind: "password", dedupeKey: `password:${user.id}:${now}`, userId: user.id }, now);
  await sendEmailsSoon(c);
  const reply = c.json({ ok: true });
  for (const cookie of response.headers.getSetCookie()) reply.headers.append("Set-Cookie", cookie);
  return reply;
});

apiRoutes.post("/account/verification", async (c) => {
  const user = c.get("user");
  if (user.emailVerified) return c.json({ error: "already_verified" }, 409);
  const db = c.get("db");
  const now = c.get("now")();
  const keys: ThrottleKey[] = [{ scope: "verify_user", keyHash: await saltedHash(user.id, c.env.IP_HASH_SALT) }];
  if (await isThrottled(db, keys, now)) return c.json({ error: "verify_locked" }, 429);
  await recordAttempts(db, keys, now);
  await authFor(c).api.sendVerificationEmail({ body: { email: user.email }, headers: c.req.raw.headers, asResponse: true });
  return c.json({ ok: true });
});

apiRoutes.use("/admin/*", requireStaff);
apiRoutes.route("/admin", adminRoutes);
