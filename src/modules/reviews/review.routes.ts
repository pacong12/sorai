import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { apiError, apiOk, parseId, parseJson } from "../../lib/http";
import { resolveSiteLocale } from "../marketing/site-locale";
import { deleteReview, findReview, listReviews, reviewableOccasion, saveReview, showReview } from "./reviews.repository";

const oneLine = (value: string) => value.replace(/\s+/g, " ").trim();
const reviewSchema = z.strictObject({
  name: z.string().max(200).transform(oneLine).pipe(z.string().min(2).max(60)),
  text: z.string().max(2000).transform(oneLine).pipe(z.string().min(20).max(400)),
  /** Without it there is nothing to keep. */
  mayPublish: z.literal(true),
});
const shownSchema = z.strictObject({ isShown: z.boolean(), updatedAt: z.string() });

/** T-099: a customer's own review. */
export const reviewRoutes = new Hono<AppEnv>();

reviewRoutes.get("/", async (c) => {
  const db = c.get("db");
  const userId = c.get("user").id;
  const [review, occasion] = await Promise.all([findReview(db, userId), reviewableOccasion(db, userId)]);
  return c.json({ canReview: occasion !== null, review: review ? { name: review.name, text: review.text, isShown: review.isShown } : null });
});

reviewRoutes.put("/", async (c) => {
  const body = await parseJson(c, reviewSchema);
  if (!body) return apiError(c, "invalid_input");
  const db = c.get("db");
  const user = c.get("user");
  const occasion = user.platformRole === "customer" ? await reviewableOccasion(db, user.id) : null;
  if (!occasion) return apiError(c, "review_not_yet");
  await saveReview(db, user.id, { name: body.name, text: body.text, locale: resolveSiteLocale(c), occasion }, c.get("now")());
  return apiOk(c);
});

reviewRoutes.delete("/", async (c) => {
  await deleteReview(c.get("db"), c.get("user").id);
  return apiOk(c);
});

/** Staff read every review before it is on the site. They can only show or hide it: the words are the customer's. */
export const reviewAdminRoutes = new Hono<AppEnv>();

reviewAdminRoutes.get("/", async (c) => c.json({ reviews: await listReviews(c.get("db")) }));

reviewAdminRoutes.post("/:id/shown", async (c) => {
  const id = parseId(c.req.param("id"));
  const body = await parseJson(c, shownSchema);
  if (id === null || !body) return apiError(c, "invalid_input");
  return (await showReview(c.get("db"), id, body, c.get("user").id, c.get("now")())) ? apiOk(c) : apiError(c, "conflict");
});
