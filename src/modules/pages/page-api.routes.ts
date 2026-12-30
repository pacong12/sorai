import { Hono } from "hono";
import { z } from "zod";
import { isLocalDate } from "../../domain/datetime";
import { parseHiddenParts, parseOccasionDetails } from "../../domain/occasion-content";
import { ownFormats, PAGE_FORMATS } from "../../domain/page-formats";
import { nextStatus } from "../../domain/page-rules";
import { validateSlug } from "../../domain/slug";
import { DEFAULT_LOCALE, LOCALE_CODES } from "../../i18n/locales";
import { starterText } from "../../i18n/starter-texts";
import { apiError, apiOk, parseJson } from "../../lib/http";
import { albumRoutes } from "../album/album.routes";
import { cardRoutes } from "../cards/card.routes";
import { shareUrl } from "../../domain/guest-link";
import { domainRoutes } from "../domains/domain.routes";
import { liveHostname } from "../domains/domains.repository";
import { memberRoutes } from "../members/member.routes";
import { videoRoutes } from "../videos/video.routes";
import { voiceRoutes } from "../voices/voice.routes";
import { senderVoice } from "../voices/voices.repository";
import { checkinRoutes } from "../checkin/checkin.routes";
import { listActiveTracks, loadPageMedia } from "../media/media.repository";
import { mediaRoutes } from "../media/media.routes";
import { BUNDLED } from "../../domain/billing";
import { loadBill } from "../payments/billing.repository";
import { visitorRegion } from "../payments/visitor-region";
import { paymentsRoutes } from "../payments/payments.routes";
import { guestDataRoutes } from "../privacy/guest-data.routes";
import { recipientsRoutes } from "../recipients/recipients.routes";
import { responsesDashboardRoutes } from "../responses/responses.routes";
import { GALLERY_LAYOUTS } from "../../domain/gallery";
import { NAME_FONT_CODES } from "../../domain/name-fonts";
import { parseYoutubeId } from "../../domain/youtube";
import { designRoutes } from "../design/design.routes";
import { contentRoutes } from "./content.routes";
import { duplicatePage } from "./duplicate-page.repository";
import { loadMemberPage, ownerOnly, type PageEnv } from "./page-access";
import { loadPageContent, setFormat, setGalleryLayout, setOccasionDetails, setParts, setStatus, setNameFont, setYoutubeId, updateDetails, type PageRow } from "./pages.repository";
import { reducedPrices } from "../../domain/discounts";
import { discountFor } from "../discounts/discounts.repository";
import { cardMailState } from "../cards/card-mail";
import { queueEmail } from "../notifications/notifications.repository";
import { sendEmailsSoon } from "../notifications/send-soon";
import { blockersOf, publishPage } from "./publish";
import { listTemplateChoices } from "./template.repository";
import { templateRoutes } from "./template.routes";

const duplicateSchema = z.strictObject({ slug: z.string().max(60) });
const detailsSchema = z.strictObject({
  lockVersion: z.number().int().min(0),
  title: z.string().trim().max(120),
  senderName: z.string().trim().max(120),
  message: z.string().trim().max(1000).default(""),
  openingText: z.string().trim().max(1000),
  closingText: z.string().trim().max(1000),
  /** Older editors still send it here; the parts list is where it is set now. */
  allowWishes: z.boolean().optional(),
  locale: z.enum(LOCALE_CODES).default(DEFAULT_LOCALE),
  rsvpDeadline: z
    .string()
    .nullable()
    .default(null)
    .transform((value) => value || null)
    .refine((value) => value === null || isLocalDate(value)),
  askFoodNote: z.boolean().default(false),
});

/** What the editor shows; internal columns such as the check-in PIN hash stay on the server. */
function pageView(page: PageRow, baseUrl: string, hostname: string | null) {
  const { id, slug, kind, occasion, status, title, senderName, message, openingText, closingText, allowWishes, locale, rsvpDeadline, askFoodNote, details, hiddenParts, galleryLayout, youtubeId, nameFont, tint, extras, format, lockVersion, templateId, suspendedReason, publishedAt, opensAt, opensZone, sendTo, mailedAt, signToken, lockHash, lockQuestion } = page;
  const publicUrl = shareUrl(`/u/${slug}`, slug, baseUrl, hostname);
  return { id, slug, kind, occasion, status, title, senderName, message, openingText, closingText, allowWishes, locale, rsvpDeadline, askFoodNote, details, hiddenParts, galleryLayout, youtubeId, nameFont, tint, extras, format, lockVersion, templateId, suspendedReason, publishedAt, publicUrl, opensAt, opensZone, sendTo, mailedAt, isLocked: lockHash !== null, lockQuestion, signUrl: signToken && new URL(`/sign/${signToken}`, baseUrl).toString() };
}

/** Everything about one page under /api/v1/pages/:id; non-members get 404 on every path. */
export const pageApiRoutes = new Hono<PageEnv>();
pageApiRoutes.use("*", loadMemberPage);
for (const path of ["/publish", "/unpublish", "/checkout", "/discount", "/receipts/*", "/guest-data/*"]) pageApiRoutes.use(path, ownerOnly);

pageApiRoutes.get("/", async (c) => {
  const page = c.get("page");
  const db = c.get("db");
  const discount = await discountFor(db, page, c.get("now")());
  const [content, blockers, media, bill, tracks, templates, voiceKey, mailState, hostname] = await Promise.all([
    loadPageContent(db, page.id),
    blockersOf(db, page),
    loadPageMedia(db, page),
    loadBill(db, page, visitorRegion(c), discount),
    listActiveTracks(db, page.id),
    listTemplateChoices(db, page.occasion),
    senderVoice(db, page.id),
    cardMailState(db, page),
    liveHostname(db, page.id),
  ]);
  const bundle = bill.covered.bundle ? "paid" : !bill.lines.some(({ code }) => code === "bundle") ? null : page.extras.includes("bundle") ? "chosen" : "cheaper";
  // With the package nothing in it costs extra any more.
  const prices = bundle ? { ...bill.prices, ...Object.fromEntries(BUNDLED.map((code) => [code, 0])) } : bill.prices;
  return c.json({
    page: pageView(page, c.env.BASE_URL, hostname),
    isOwner: c.get("role") === "owner",
    content,
    blockers,
    photos: media.photos,
    video: media.video,
    canUploadVideo: c.get("videos") !== null,
    voiceKey,
    mailState,
    musicTrackId: media.music?.id ?? null,
    bill: { lines: bill.lines, totalAmount: bill.totalAmount, currency: bill.currency },
    /** Today's prices, and the normal ones to cross out beside them. */
    prices: discount ? reducedPrices(prices, discount.percent) : prices,
    normalPrices: prices,
    /** T-133: "paid", "chosen" by the owner, or "cheaper" than what is on the page bought apart. */
    bundle,
    discount: discount && { code: discount.code, percent: discount.percent, lastDay: discount.lastDay, isPublic: discount.isPublic },
    paid: bill.covered,
    tracks,
    starter: starterText(page.locale, page.occasion),
    templates,
  });
});

pageApiRoutes.put("/details", async (c) => {
  const body = await parseJson(c, detailsSchema);
  if (!body) return apiError(c, "invalid_input");
  const { lockVersion, allowWishes, ...details } = body;
  const result = await updateDetails(c.get("db"), c.get("page").id, lockVersion, { ...details, ...(allowWishes === undefined ? {} : { allowWishes }) }, c.get("now")());
  return result.ok ? apiOk(c) : apiError(c, result.error);
});

const occasionDetailsSchema = z.record(z.string().max(40), z.string().max(2000));

pageApiRoutes.put("/occasion-details", async (c) => {
  const page = c.get("page");
  const body = await parseJson(c, occasionDetailsSchema);
  const details = body && parseOccasionDetails(page.occasion, body);
  if (!details?.ok) return apiError(c, details?.key === "contactPhone" ? "phone_invalid" : "invalid_input");
  await setOccasionDetails(c.get("db"), page.id, details.value, c.get("now")());
  return apiOk(c);
});

/** T-032: which parts the page uses. What was filled in stays when a part is switched off. */
pageApiRoutes.put("/parts", async (c) => {
  const page = c.get("page");
  const body = await parseJson(c, z.strictObject({ hidden: z.array(z.string().max(40)).max(40), allowWishes: z.boolean() }));
  const hidden = body && parseHiddenParts(page.occasion, body.hidden);
  if (!hidden) return apiError(c, "invalid_input");
  await setParts(c.get("db"), page.id, hidden, body.allowWishes, c.get("now")());
  return apiOk(c);
});

/** T-040: only the arrangement changes; the photos and their price do not. */
pageApiRoutes.put("/gallery-layout", async (c) => {
  const body = await parseJson(c, z.strictObject({ layout: z.enum(GALLERY_LAYOUTS) }));
  if (!body) return apiError(c, "invalid_input");
  await setGalleryLayout(c.get("db"), c.get("page").id, body.layout, c.get("now")());
  return apiOk(c);
});

const nameFontSchema = z.strictObject({ nameFont: z.enum(NAME_FONT_CODES) });

/** T-080: the letters of the names and headings. */
pageApiRoutes.put("/name-font", async (c) => {
  const body = await parseJson(c, nameFontSchema);
  if (!body) return apiError(c, "invalid_input");
  await setNameFont(c.get("db"), c.get("page").id, body.nameFont, c.get("now")());
  return apiOk(c);
});

/** T-075: an empty link takes the video off the page. */
pageApiRoutes.put("/video", async (c) => {
  const body = await parseJson(c, z.strictObject({ link: z.string().max(300) }));
  if (!body) return apiError(c, "invalid_input");
  const youtubeId = body.link.trim() ? parseYoutubeId(body.link) : null;
  if (body.link.trim() && !youtubeId) return apiError(c, "video_link_invalid");
  await setYoutubeId(c.get("db"), c.get("page").id, youtubeId, c.get("now")());
  return apiOk(c);
});

pageApiRoutes.put("/format", async (c) => {
  const page = c.get("page");
  const body = await parseJson(c, z.strictObject({ format: z.enum(PAGE_FORMATS) }));
  if (!body || !ownFormats(page.occasion, page.format).includes(body.format)) return apiError(c, "invalid_input");
  await setFormat(c.get("db"), page.id, body.format, c.get("now")());
  return apiOk(c);
});

pageApiRoutes.post("/publish", async (c) => {
  const db = c.get("db");
  const page = c.get("page");
  const now = c.get("now")();
  const result = await publishPage(db, page, now);
  if (!result.ok) return apiError(c, result.error);
  // Only the first time; putting a page back online needs no email.
  if (!page.publishedAt) {
    await queueEmail(db, { kind: "published", dedupeKey: `published:${page.id}`, userId: c.get("user").id, pageId: page.id }, now);
    await sendEmailsSoon(c);
  }
  return apiOk(c);
});

pageApiRoutes.post("/unpublish", async (c) => {
  const page = c.get("page");
  const target = nextStatus(page.status, "unpublish");
  if (!target) return apiError(c, "transition_denied");
  await setStatus(c.get("db"), page.id, target, c.get("now")());
  return apiOk(c);
});

pageApiRoutes.post("/duplicate", async (c) => {
  const body = await parseJson(c, duplicateSchema);
  if (!body) return apiError(c, "invalid_input");
  const slug = validateSlug(body.slug);
  if (!slug.ok) return apiError(c, `slug_${slug.error}`);
  const copy = await duplicatePage(c.get("db"), c.get("page").id, { slug: slug.value, userId: c.get("user").id, now: c.get("now")() });
  return copy.ok ? c.json({ id: copy.value }, 201) : apiError(c, copy.error);
});

pageApiRoutes.route("/", contentRoutes);
pageApiRoutes.route("/", mediaRoutes);
pageApiRoutes.route("/", designRoutes);
pageApiRoutes.route("/", cardRoutes);
pageApiRoutes.route("/", memberRoutes);
pageApiRoutes.route("/", domainRoutes);
pageApiRoutes.route("/", voiceRoutes);
pageApiRoutes.route("/", videoRoutes);
pageApiRoutes.route("/", albumRoutes);
pageApiRoutes.route("/", recipientsRoutes);
pageApiRoutes.route("/", paymentsRoutes);
pageApiRoutes.route("/", checkinRoutes);
pageApiRoutes.route("/", guestDataRoutes);
pageApiRoutes.route("/", templateRoutes);
pageApiRoutes.route("/", responsesDashboardRoutes);
