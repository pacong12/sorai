import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { z } from "zod";
import { isDay, MAX_AMOUNT, PLAN_CATEGORIES, PLAN_CUSTOMS, VENDOR_STATES } from "../../domain/planner";
import type { AppEnv } from "../../env";
import { planTaskNames } from "../../i18n/plan-tasks";
import { apiError, apiOk, parseId, parseJson } from "../../lib/http";
import type { Result } from "../../lib/result";
import { resolveSiteLocale } from "../marketing/site-locale";
import { addCustom, addPayment, addTask, addVendor, createPlanner, deletePayment, deletePlanner, deleteTask, deleteVendor, editPayment, editTask, editVendor, findJoin, findPlanner, joinPlanner, listPlanners, loadPlanner, type PlannerAccess, removeHelper, savePlanner, setEnvelope, setJoinToken, setSeesMoney } from "./planner.repository";

const title = z.string().trim().min(1).max(120);
const note = z.string().trim().max(1000);
const day = z.string().refine((value) => value === "" || isDay(value));
const amount = z.number().int().min(0).max(MAX_AMOUNT);
const currency = z.string().refine((code) => Intl.supportedValuesOf("currency").includes(code));
const newSchema = z.strictObject({ title, eventOn: day, currency, customs: z.array(z.enum(PLAN_CUSTOMS)).max(PLAN_CUSTOMS.length) });
const settingsSchema = z.strictObject({ title, eventOn: day, currency, budget: amount, pageId: z.number().int().positive().nullable(), remind: z.boolean() });
const taskSchema = z.strictObject({ title, note, dueOn: day });
const vendorSchema = z.strictObject({ category: z.enum(PLAN_CATEGORIES), name: title, phone: z.string().trim().max(30).regex(/^[+\d\s()./-]*$/), state: z.enum(VENDOR_STATES), price: amount, note });
const paymentSchema = z.strictObject({ vendorId: z.number().int().positive(), label: title, amount: amount.min(1), dueOn: day, paidOn: day });

type PlannerEnv = { Bindings: AppEnv["Bindings"]; Variables: AppEnv["Variables"] & { access: PlannerAccess } };

/** T-122: one plan. Everyone in it ticks off tasks; money needs the owner's word, and the settings are the owner's. */
const planRoutes = new Hono<PlannerEnv>();
const ownerOnly = createMiddleware<PlannerEnv>(async (c, next) => (c.get("access").isOwner ? next() : c.notFound()));
const moneyOnly = createMiddleware<PlannerEnv>(async (c, next) => (c.get("access").seesMoney ? next() : c.notFound()));

planRoutes.use("*", async (c, next) => {
  const id = parseId(c.req.param("plannerId"));
  const access = id === null ? undefined : await findPlanner(c.get("db"), c.get("user").id, id);
  if (!access) return c.json({ error: "not_found" }, 404);
  c.set("access", access);
  await next();
});

planRoutes.get("/", async (c) => c.json(await loadPlanner(c.get("db"), c.get("access"))));

planRoutes.put("/", ownerOnly, async (c) => {
  const body = await parseJson(c, settingsSchema);
  if (!body) return apiError(c, "invalid_input");
  const saved = await savePlanner(c.get("db"), c.get("access").planner, body, c.get("now")());
  return saved.ok ? apiOk(c) : apiError(c, saved.error);
});

planRoutes.delete("/", ownerOnly, async (c) => {
  await deletePlanner(c.get("db"), c.get("access").planner.id);
  return apiOk(c);
});

const answer = (c: Parameters<typeof apiError>[0], result: Result<void, string>) => (result.ok ? apiOk(c) : apiError(c, result.error));
const found = (c: Parameters<typeof apiError>[0], isFound: boolean) => (isFound ? apiOk(c) : apiError(c, "not_found"));

planRoutes.post("/tasks", async (c) => {
  const body = await parseJson(c, taskSchema);
  return body ? answer(c, await addTask(c.get("db"), c.get("access").planner.id, body, c.get("now")())) : apiError(c, "invalid_input");
});

planRoutes.post("/customs", async (c) => {
  const body = await parseJson(c, z.strictObject({ custom: z.enum(PLAN_CUSTOMS) }));
  return body ? answer(c, await addCustom(c.get("db"), c.get("access").planner, body.custom, planTaskNames(resolveSiteLocale(c)), c.get("now")())) : apiError(c, "invalid_input");
});

planRoutes.put("/tasks/:id{[0-9]+}", async (c) => {
  const body = await parseJson(c, z.strictObject({ ...taskSchema.shape, isDone: z.boolean() }).partial());
  if (!body) return apiError(c, "invalid_input");
  const { isDone, ...task } = body;
  const change = { ...task, ...(isDone === undefined ? {} : { doneOn: isDone ? c.get("now")().slice(0, 10) : "" }) };
  if (Object.keys(change).length === 0) return apiError(c, "invalid_input");
  // Only what was sent: with a key set to undefined Drizzle would have nothing to do.
  return found(c, await editTask(c.get("db"), c.get("access").planner.id, Number(c.req.param("id")), change as Parameters<typeof editTask>[3]));
});

planRoutes.delete("/tasks/:id{[0-9]+}", async (c) => found(c, await deleteTask(c.get("db"), c.get("access").planner.id, Number(c.req.param("id")))));

planRoutes.put("/envelopes/:category", moneyOnly, async (c) => {
  const category = PLAN_CATEGORIES.find((name) => name === c.req.param("category"));
  const body = await parseJson(c, z.strictObject({ amount }));
  if (!body || !category) return apiError(c, "invalid_input");
  await setEnvelope(c.get("db"), c.get("access").planner.id, category, body.amount);
  return apiOk(c);
});

planRoutes.post("/vendors", moneyOnly, async (c) => {
  const body = await parseJson(c, vendorSchema);
  return body ? answer(c, await addVendor(c.get("db"), c.get("access").planner.id, body, c.get("now")())) : apiError(c, "invalid_input");
});

planRoutes.put("/vendors/:id{[0-9]+}", moneyOnly, async (c) => {
  const body = await parseJson(c, vendorSchema);
  return body ? found(c, await editVendor(c.get("db"), c.get("access").planner.id, Number(c.req.param("id")), body)) : apiError(c, "invalid_input");
});

planRoutes.delete("/vendors/:id{[0-9]+}", moneyOnly, async (c) => found(c, await deleteVendor(c.get("db"), c.get("access").planner.id, Number(c.req.param("id")))));

planRoutes.post("/payments", moneyOnly, async (c) => {
  const body = await parseJson(c, paymentSchema);
  return body ? answer(c, await addPayment(c.get("db"), c.get("access").planner.id, body, c.get("now")())) : apiError(c, "invalid_input");
});

planRoutes.put("/payments/:id{[0-9]+}", moneyOnly, async (c) => {
  const body = await parseJson(c, paymentSchema);
  return body ? found(c, await editPayment(c.get("db"), c.get("access").planner.id, Number(c.req.param("id")), body)) : apiError(c, "invalid_input");
});

planRoutes.delete("/payments/:id{[0-9]+}", moneyOnly, async (c) => found(c, await deletePayment(c.get("db"), c.get("access").planner.id, Number(c.req.param("id")))));

/** A new link takes the place of the old one. */
planRoutes.post("/link", ownerOnly, async (c) => {
  await setJoinToken(c.get("db"), c.get("access").planner.id, crypto.randomUUID().replaceAll("-", ""));
  return apiOk(c);
});

planRoutes.delete("/link", ownerOnly, async (c) => {
  await setJoinToken(c.get("db"), c.get("access").planner.id, null);
  return apiOk(c);
});

planRoutes.put("/helpers/:userId", ownerOnly, async (c) => {
  const body = await parseJson(c, z.strictObject({ seesMoney: z.boolean() }));
  return body ? found(c, await setSeesMoney(c.get("db"), c.get("access").planner.id, c.req.param("userId"), body.seesMoney)) : apiError(c, "invalid_input");
});

/** The owner lets someone go, or someone leaves. */
planRoutes.delete("/helpers/:userId", async (c) => {
  const asked = c.req.param("userId");
  const me = c.get("user").id;
  const userId = asked === "me" ? me : asked;
  return c.get("access").isOwner || userId === me ? found(c, await removeHelper(c.get("db"), c.get("access").planner.id, userId)) : apiError(c, "not_found");
});

export const plannerRoutes = new Hono<AppEnv>();

plannerRoutes.get("/", async (c) => c.json({ planners: await listPlanners(c.get("db"), c.get("user").id) }));

plannerRoutes.post("/", async (c) => {
  const body = await parseJson(c, newSchema);
  if (!body) return apiError(c, "invalid_input");
  const created = await createPlanner(c.get("db"), c.get("user").id, body, planTaskNames(resolveSiteLocale(c)), c.get("now")());
  return created.ok ? c.json({ id: created.value }, 201) : apiError(c, created.error);
});

const JOIN = "/join/:token{[0-9a-f]{32}}";

/** Holding the link is the permission; what they may see stays the owner's choice. */
plannerRoutes.get(JOIN, async (c) => {
  const plan = await findJoin(c.get("db"), c.req.param("token"));
  return plan ? c.json({ title: plan.title, invitedBy: plan.invitedBy }) : apiError(c, "invite_invalid");
});

plannerRoutes.post(JOIN, async (c) => {
  const plan = await findJoin(c.get("db"), c.req.param("token"));
  if (!plan) return apiError(c, "invite_invalid");
  const joined = await joinPlanner(c.get("db"), plan, c.get("user").id, c.get("now")());
  return joined.ok ? c.json({ id: plan.id }) : apiError(c, joined.error);
});

plannerRoutes.route("/:plannerId{[0-9]+}", planRoutes);
