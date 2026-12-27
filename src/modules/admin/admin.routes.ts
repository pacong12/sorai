import { Hono } from "hono";
import { z } from "zod";
import { MAX_MUSIC_BYTES, isMp3 } from "../../domain/audio-sniff";
import { nextStatus } from "../../domain/page-rules";
import { askGateway, hasGateway } from "../payments/provider-status";
import { paymentOutcome } from "../../domain/payment-outcome";
import { PLATFORM_ROLES } from "../../domain/platform-roles";
import type { AppEnv } from "../../env";
import { parseId, parseJson } from "../../lib/http";
import { musicObjectKey } from "../media/serve.routes";
import { sendEmailsSoon } from "../notifications/send-soon";
import { findOrderByPublicId, listPaidOrders, recordPaymentEvent } from "../payments/payments.repository";
import {
  addTrack,
  auditInsert,
  changePageStatus,
  findPageStatus,
  listAdminOrders,
  listAdminPages,
  listAdminUsers,
  listAllTracks,
  listAuditLog,
  setTrackActive,
  setUserRole,
  userExists,
} from "./admin.repository";
import { catalogRoutes } from "./catalog.routes";
import { loadAdminOverview } from "./overview.repository";
import { toCsv } from "../../domain/csv";
import { paymentRows } from "./payment-rows";
import { listContacts } from "../contacts/contacts.repository";
import { discountAdminRoutes } from "../discounts/discount-admin.routes";
import { reviewAdminRoutes } from "../reviews/review.routes";
import { financeRoutes } from "../finance/finance.routes";
import { trafficRoutes } from "../traffic/traffic.routes";
import { requireSuperAdmin } from "./require-super-admin";

const suspendSchema = z.strictObject({ reason: z.string().trim().min(5).max(300) });
const roleSchema = z.strictObject({ role: z.enum(PLATFORM_ROLES) });
const activeSchema = z.strictObject({ isActive: z.boolean() });
const trackSchema = z.object({
  title: z.string().trim().min(1).max(120),
  artist: z.string().trim().min(1).max(120),
  license: z.string().trim().min(3).max(300),
  file: z.instanceof(File),
});
const MAX_MUSIC_BODY = MAX_MUSIC_BYTES + 64 * 1024;

const searchQuery = (raw: string | undefined) => (raw ?? "").trim().slice(0, 80);

/** F-30: mounted behind requireStaff, so every route here is support or super admin only. */
export const adminRoutes = new Hono<AppEnv>();

adminRoutes.get("/overview", async (c) => c.json(await loadAdminOverview(c.get("db"))));
adminRoutes.get("/pages", async (c) => c.json({ pages: await listAdminPages(c.get("db"), searchQuery(c.req.query("q"))) }));

/** BR-06: suspending needs a reason the owner will see; restoring returns the page to draft. */
adminRoutes.post("/pages/:id/suspend", async (c) => {
  const pageId = parseId(c.req.param("id"));
  const body = await parseJson(c, suspendSchema);
  if (pageId === null || !body) return c.json({ error: "invalid_input" }, 400);
  const db = c.get("db");
  const current = await findPageStatus(db, pageId);
  if (!current) return c.json({ error: "not_found" }, 404);
  const next = nextStatus(current, "suspend");
  if (!next) return c.json({ error: "transition_denied" }, 422);
  const entry = { actorUserId: c.get("user").id, action: "page.suspend" as const, entityType: "page" as const, entityId: String(pageId), meta: { from: current, reason: body.reason } };
  await changePageStatus(db, pageId, next, body.reason, entry, c.get("now")());
  return c.json({ status: next });
});

adminRoutes.post("/pages/:id/restore", async (c) => {
  const pageId = parseId(c.req.param("id"));
  if (pageId === null) return c.json({ error: "invalid_input" }, 400);
  const db = c.get("db");
  const current = await findPageStatus(db, pageId);
  if (!current) return c.json({ error: "not_found" }, 404);
  const next = nextStatus(current, "restore");
  if (!next) return c.json({ error: "transition_denied" }, 422);
  const entry = { actorUserId: c.get("user").id, action: "page.restore" as const, entityType: "page" as const, entityId: String(pageId) };
  await changePageStatus(db, pageId, next, null, entry, c.get("now")());
  return c.json({ status: next });
});

adminRoutes.get("/users", async (c) => c.json({ users: await listAdminUsers(c.get("db"), searchQuery(c.req.query("q"))) }));

adminRoutes.post("/users/:id/role", requireSuperAdmin, async (c) => {
  const userId = c.req.param("id");
  const body = await parseJson(c, roleSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);
  const actor = c.get("user");
  // A super admin demoting themselves could leave the platform with nobody able to manage roles.
  if (userId === actor.id) return c.json({ error: "own_role" }, 422);
  const db = c.get("db");
  if (!(await userExists(db, userId))) return c.json({ error: "not_found" }, 404);
  await setUserRole(db, userId, body.role, { actorUserId: actor.id, action: "user.role", entityType: "user", entityId: userId, meta: { role: body.role } }, c.get("now")());
  return c.json({ platformRole: body.role });
});

adminRoutes.get("/orders", async (c) => c.json({ orders: await listAdminOrders(c.get("db")) }));

/** T-088: for the bookkeeping. It names buyers, so only a super admin gets it and each download is logged. */
adminRoutes.get("/payments.csv", requireSuperAdmin, async (c) => {
  const db = c.get("db");
  const now = c.get("now")();
  const paid = await listPaidOrders(db);
  await auditInsert(db, { actorUserId: c.get("user").id, action: "order.export", entityType: "order", entityId: "paid", meta: { rows: paid.length } }, now);
  return c.body(toCsv(paymentRows(paid)), 200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="wrenletters-payments-${now.slice(0, 10)}.csv"`,
    "Cache-Control": "private, no-store",
  });
});

/** T-089: customers who agreed to hear from us. */
adminRoutes.get("/contacts", requireSuperAdmin, async (c) => c.json({ contacts: await listContacts(c.get("db")) }));

adminRoutes.get("/contacts.csv", requireSuperAdmin, async (c) => {
  const db = c.get("db");
  const now = c.get("now")();
  const found = await listContacts(db);
  await auditInsert(db, { actorUserId: c.get("user").id, action: "contact.export", entityType: "user", entityId: "contacts", meta: { rows: found.length } }, now);
  const rows = found.map((contact) => [contact.name, contact.email, contact.newsSince, contact.whatsapp, contact.whatsappSince, contact.birthday, contact.locale, contact.pages, contact.paid]);
  return c.body(toCsv([["Nama", "Email", "Izin email sejak", "WhatsApp", "Izin WhatsApp sejak", "Ulang tahun (bulan-tanggal)", "Bahasa", "Halaman", "Pesanan lunas"], ...rows]), 200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="wrenletters-contacts-${now.slice(0, 10)}.csv"`,
    "Cache-Control": "private, no-store",
  });
});

/** Asks the order's own gateway when a webhook never arrived; fulfils with the same checks as the webhook. */
adminRoutes.post("/orders/:publicId/reconcile", async (c) => {
  const db = c.get("db");
  const order = await findOrderByPublicId(db, c.req.param("publicId"));
  if (!order) return c.json({ error: "not_found" }, 404);
  const gateways = { nyecan: c.get("payments"), polar: c.get("polar") };
  if (!hasGateway(order, gateways)) return c.json({ error: "payments_unavailable" }, 503);
  const answer = await askGateway(order, gateways);
  if (!answer) return c.json({ error: "payment_failed" }, 502);
  const { payment, raw } = answer;
  const now = c.get("now")();
  const outcome = paymentOutcome(true, payment, order);
  await recordPaymentEvent(
    db,
    { providerEventId: `reconcile:${order.publicId}:${now}`, eventType: "admin.reconcile", outcome, orderId: order.id, payloadJson: JSON.stringify(raw), receivedAt: now },
    outcome === "fulfilled" ? order : undefined,
  );
  if (outcome === "fulfilled") await sendEmailsSoon(c);
  await auditInsert(db, { actorUserId: c.get("user").id, action: "order.reconcile", entityType: "order", entityId: order.publicId, meta: { providerStatus: payment.status, outcome } }, now);
  return c.json({ providerStatus: payment.status, outcome });
});

adminRoutes.get("/audit", async (c) => c.json({ entries: await listAuditLog(c.get("db")) }));

adminRoutes.get("/music", async (c) => c.json({ tracks: await listAllTracks(c.get("db")) }));

/** F-23: only an admin adds tracks, each with the licence that allows Wrenletters to play it. */
adminRoutes.post("/music", async (c) => {
  if (Number(c.req.header("content-length") ?? 0) > MAX_MUSIC_BODY) return c.json({ error: "music_too_large" }, 413);
  const parsed = trackSchema.safeParse(await c.req.parseBody());
  if (!parsed.success) return c.json({ error: "invalid_input" }, 400);
  const { file, ...meta } = parsed.data;
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength > MAX_MUSIC_BYTES) return c.json({ error: "music_too_large" }, 413);
  if (!isMp3(bytes)) return c.json({ error: "music_type" }, 415);
  const storageKey = crypto.randomUUID();
  await c.env.MEDIA.put(musicObjectKey(storageKey), bytes, { httpMetadata: { contentType: "audio/mpeg" } });
  try {
    await addTrack(c.get("db"), { ...meta, storageKey, bytes: bytes.byteLength }, c.get("user").id, c.get("now")());
  } catch (error) {
    await c.env.MEDIA.delete(musicObjectKey(storageKey));
    throw error;
  }
  return c.json({ storageKey }, 201);
});

adminRoutes.post("/music/:id/active", async (c) => {
  const trackId = parseId(c.req.param("id"));
  const body = await parseJson(c, activeSchema);
  if (trackId === null || !body) return c.json({ error: "invalid_input" }, 400);
  const found = await setTrackActive(c.get("db"), trackId, body.isActive, c.get("user").id, c.get("now")());
  return found ? c.json({ isActive: body.isActive }) : c.json({ error: "not_found" }, 404);
});

adminRoutes.route("/discounts", discountAdminRoutes);
adminRoutes.route("/reviews", reviewAdminRoutes);
adminRoutes.route("/traffic", trafficRoutes);
adminRoutes.route("/finance", financeRoutes);
adminRoutes.route("/", catalogRoutes);
