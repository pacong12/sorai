import { type Context, Hono } from "hono";
import { z } from "zod";
import { brand } from "../../config/brand";
import { sheetsShown } from "../../domain/design/sheets";
import { paidContent } from "../payments/billing.repository";
import type { AppEnv } from "../../env";
import { eventInstant } from "../../domain/datetime";
import { guestCode, guestPath } from "../../domain/guest-link";
import { buildIcs } from "../../domain/ics";
import { acceptsResponses, isPubliclyVisible, rsvpDeadlinePassed } from "../../domain/page-rules";
import { drawable, shareDay, type ShareCard } from "../../domain/share-card";
import { type PageTheme, scenePicture } from "../../domain/themes";
import { tintOf } from "../../domain/theme-tints";
import { DEFAULT_LOCALE, isLocale } from "../../i18n/locales";
import { publicMessages } from "../../i18n/public-messages";
import { waitsUntil } from "../../domain/schedule";
import { isRecipientCode } from "../../domain/recipient-code";
import { optionalText } from "../../lib/form-fields";
import { parseForm, parseId, redirectWithMessage } from "../../lib/http";
import { sitePath } from "../../lib/languages";
import { saltedHash } from "../../lib/salted-hash";
import { PublicPageView, type Viewer } from "../../views/public/page-view";
import { type EventRow, findEvent, listEventTimes, visibleEvents } from "../pages/page-content.repository";
import { findPageBySlug, loadPageContent, type PageRow } from "../pages/pages.repository";
import { findPictureKey, loadDesign, pictureObjectKey } from "../design/design.repository";
import { loadPageMedia } from "../media/media.repository";
import { findTemplateTheme } from "../pages/template.repository";
import { findRecipientByCode, invitedEventIds, markOpened, type RecipientRow } from "../recipients/recipients.repository";
import { senderVoice } from "../voices/voices.repository";
import { isLockedFor, tryAnswer } from "../cards/card-lock";
import { MAX_LOCK_ANSWER } from "../../domain/card-lock";
import { LockedCardView } from "../../views/public/locked-card";
import { WaitingCardView } from "../../views/public/waiting-card";
import { albumPath } from "../album/album.routes";
import { listNotes, listWishes, saveRsvp } from "./responses.repository";
import { saveWish, WISH_LIMIT } from "./save-wish";
import { voiceTooLarge, wishFields } from "./wish-form";

const DEFAULT_PAX_QUOTA = 2;
const MAX_PAX = 10;
const DEFAULT_EVENT_MS = 2 * 60 * 60 * 1000;

const rsvpSchema = z.object({
  to: optionalText(8),
  name: optionalText(80),
  attendance: z.enum(["yes", "no", "maybe"]),
  pax: z.coerce.number().int().min(1).max(MAX_PAX).default(1),
  foodNote: optionalText(200),
});

const unlockSchema = z.object({ to: optionalText(8), answer: z.string().max(MAX_LOCK_ANSWER) });

export const publicRoutes = new Hono<AppEnv>();

async function loadVisiblePage(c: Context<AppEnv>): Promise<PageRow | undefined> {
  const page = await findPageBySlug(c.get("db"), c.req.param("slug") ?? "");
  return page && isPubliclyVisible(page.status) ? page : undefined;
}

async function resolveRecipient(c: Context<AppEnv>, page: PageRow, code: string | null | undefined): Promise<RecipientRow | undefined> {
  // BR-04: archived pages no longer greet recipients by name.
  if (!code || !isRecipientCode(code) || !acceptsResponses(page.status)) return undefined;
  return findRecipientByCode(c.get("db"), page.id, code);
}

function pagePath(page: PageRow, recipient: RecipientRow | undefined): string {
  return recipient ? guestPath(page.slug, recipient.name, recipient.code) : `/u/${page.slug}`;
}

publicRoutes.get("/u/:slug", async (c) => {
  const page = await loadVisiblePage(c);
  if (!page) return c.notFound();
  const legacyCode = c.req.query("to");
  if (legacyCode !== undefined) {
    // Links sent before T-010 used ?to=CODE; keep them working under the new address.
    const recipient = await resolveRecipient(c, page, legacyCode.toUpperCase());
    return c.redirect(pagePath(page, recipient), 301);
  }
  return renderPage(c, page, undefined);
});

publicRoutes.get("/u/:slug/:guest", async (c) => {
  const page = await loadVisiblePage(c);
  if (!page) return c.notFound();
  const recipient = await resolveRecipient(c, page, guestCode(c.req.param("guest")));
  const canonical = pagePath(page, recipient);
  if (new URL(c.req.url).pathname !== canonical) return c.redirect(canonical, recipient ? 301 : 302);
  return renderPage(c, page, recipient);
});

async function renderPage(c: Context<AppEnv>, page: PageRow, recipient: RecipientRow | undefined) {
  const db = c.get("db");
  // T-092: until then nothing of the card leaves the server, and nobody has "opened" it.
  const opens = page.kind === "card" ? waitsUntil(page, c.get("now")()) : null;
  if (opens) return c.html(<WaitingCardView page={page} theme={await findTemplateTheme(db, page.templateId)} recipientName={recipient?.name ?? null} opens={opens} />);
  if (await isLockedFor(c, page)) {
    c.header("Cache-Control", "private, no-store");
    return c.html(<LockedCardView page={page} theme={await findTemplateTheme(db, page.templateId)} recipientName={recipient?.name ?? null} recipientCode={recipient?.code ?? null} flash={c.req.query("msg")} />);
  }
  if (recipient && !recipient.openedAt) await markOpened(db, recipient.id, c.get("now")());
  const [allContent, allMedia, wishes, theme, invitedIds, notes, voiceKey, drawing] = await Promise.all([
    loadPageContent(db, page.id),
    loadPageMedia(db, page),
    page.allowWishes && page.kind === "invitation" ? listWishes(db, page.id, { includeHidden: false }) : Promise.resolve([]),
    findTemplateTheme(db, page.templateId),
    recipient ? invitedEventIds(db, recipient.id) : [],
    page.kind === "card" ? listNotes(db, page.id, { includeHidden: false }) : [],
    page.kind === "card" ? senderVoice(db, page.id) : null,
    page.format === "canvas" ? loadDesign(db, page.id) : null,
  ]);
  const { media, hasCheckin, hasAlbum, isBranded, assets } = await paidContent(db, page, allMedia);
  const content = { ...allContent, events: visibleEvents(allContent.events, invitedIds) };
  const now = c.get("now")();
  const card = shareCard(page, theme, allContent.events);
  const viewer: Viewer = {
    recipientName: recipient?.name ?? null,
    recipientCode: recipient?.code ?? null,
    paxQuota: recipient?.paxQuota ?? DEFAULT_PAX_QUOTA,
  };
  return c.html(
    <PublicPageView
      page={page}
      theme={theme}
      content={content}
      media={media}
      wishes={wishes}
      notes={notes}
      voiceKey={voiceKey}
      drawn={drawing && { design: sheetsShown(drawing.design, assets), nonce: c.get("secureHeadersNonce") }}
      albumHref={hasAlbum ? albumPath(page.slug) : undefined}
      viewer={viewer}
      acceptsResponses={acceptsResponses(page.status)}
      rsvpOpen={!rsvpDeadlinePassed(page.rsvpDeadline, allContent.events, now)}
      showWatermark={isBranded}
      siteHref={siteLink(page.locale, c.env.BASE_URL)}
      checkinQr={hasCheckin && recipient && page.status === "published" ? `/c/${page.slug}/${recipient.code}/qr` : undefined}
      formAction={`/u/${page.slug}`}
      now={now}
      calendarBase={`/u/${page.slug}/calendar`}
      flash={c.req.query("msg")}
      share={{ image: `/share/${page.slug}/card.png?v=${(await saltedHash(JSON.stringify([card, drawing?.pictureKey]), page.slug)).slice(0, SHARE_VERSION_LENGTH)}`, line: card.line }}
    />,
  );
}

/** From the small line under a free card to our front page, in the language of the card. */
const siteLink = (locale: string, baseUrl: string) => new URL(`${sitePath("/", isLocale(locale) ? locale : DEFAULT_LOCALE)}?utm_source=card`, baseUrl).href;

/** Chat apps keep a picture by its address, so a changed card needs a new one. */
const SHARE_VERSION_LENGTH = 10;

/** What everyone who has the link may see; a private event stays out of it. */
function shareCard(page: PageRow, theme: PageTheme, events: EventRow[]): ShareCard {
  const locale = isLocale(page.locale) ? page.locale : DEFAULT_LOCALE;
  const day = visibleEvents(events, []).map((event) => event.startsAt).sort()[0];
  const line = page.kind === "card" ? (page.senderName ? drawable(publicMessages(locale).from(page.senderName)) : "") : day ? shareDay(day, locale) : "";
  return { theme, tint: tintOf(theme, page.tint), picture: scenePicture(theme, page.occasion, page.tint), nameFont: page.nameFont, title: drawable(page.title || page.senderName), line };
}

/** T-083: the picture beside the link in WhatsApp and other chats. */
publicRoutes.get("/share/:slug/card.png", async (c) => {
  const page = await loadVisiblePage(c);
  if (!page) return c.notFound();
  const db = c.get("db");
  const [content, theme] = await Promise.all([loadPageContent(db, page.id), findTemplateTheme(db, page.templateId)]);
  // Before a card opens, or while it is locked, its picture would give it away.
  const drawn = page.format === "canvas" && !page.lockHash && !waitsUntil(page, c.get("now")()) ? await findPictureKey(db, page.id) : null;
  const picture = drawn && (await c.env.MEDIA.get(pictureObjectKey(drawn)));
  if (picture) return c.body(await picture.arrayBuffer(), 200, { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" });
  const png = await c.env.SHARE_PICTURE?.(shareCard(page, theme, content.events)).catch((error: unknown) => console.error("Link preview failed", error));
  if (!png) return c.redirect("/brand/share.png", 302);
  return c.body(new Uint8Array(png), 200, { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" });
});

/** F-25: one event as an .ics file; times are converted to UTC. */
publicRoutes.get("/u/:slug/calendar/:eid", async (c) => {
  const page = await loadVisiblePage(c);
  const eventId = parseId(c.req.param("eid"));
  if (!page || page.kind !== "invitation" || eventId === null) return c.notFound();
  const event = await findEvent(c.get("db"), page.id, eventId);
  if (event?.isPrivate) {
    const recipient = await resolveRecipient(c, page, c.req.query("to"));
    if (!recipient || !(await invitedEventIds(c.get("db"), recipient.id)).includes(event.id)) return c.notFound();
  }
  const start = event ? eventInstant(event.startsAt, event.timezone) : null;
  if (!event || !start) return c.notFound();
  const givenEnd = event.endsAt ? eventInstant(event.endsAt, event.timezone) : null;
  const end = givenEnd && givenEnd > start ? givenEnd : new Date(start.getTime() + DEFAULT_EVENT_MS);
  const url = new URL(`/u/${page.slug}`, c.env.BASE_URL);
  const ics = buildIcs(
    {
      uid: `event-${event.id}@${url.hostname}`,
      start,
      end,
      summary: page.title ? `${event.title} · ${page.title}` : event.title,
      location: `${event.venueName}, ${event.address}`,
      description: url.toString(),
      url: url.toString(),
    },
    new Date(c.get("now")()),
    brand.name,
  );
  return c.body(ics, 200, {
    "Content-Type": "text/calendar; charset=utf-8",
    "Content-Disposition": `attachment; filename="${page.slug}-${event.id}.ics"`,
  });
});

publicRoutes.post("/u/:slug/rsvp", async (c) => {
  const page = await loadVisiblePage(c);
  if (!page || page.kind !== "invitation" || page.hiddenParts.includes("rsvp")) return c.notFound();
  const form = await parseForm(c, rsvpSchema);
  const recipient = await resolveRecipient(c, page, form?.to);
  const back = pagePath(page, recipient);
  if (!acceptsResponses(page.status)) return redirectWithMessage(c, back, "closed");
  const now = c.get("now")();
  if (rsvpDeadlinePassed(page.rsvpDeadline, await listEventTimes(c.get("db"), page.id), now)) return redirectWithMessage(c, back, "rsvp_closed");
  const name = recipient?.name ?? form?.name;
  if (!form || !name) return redirectWithMessage(c, back, "invalid_input", "#rsvp");
  const quota = recipient?.paxQuota ?? DEFAULT_PAX_QUOTA;
  if (recipient && form.attendance === "yes" && form.pax > quota) return redirectWithMessage(c, back, "pax_over_quota");
  await saveRsvp(c.get("db"), {
    pageId: page.id,
    recipientId: recipient?.id ?? null,
    name,
    attendance: form.attendance,
    pax: form.attendance === "yes" ? form.pax : 0,
    foodNote: page.askFoodNote && form.attendance !== "no" ? form.foodNote : null,
    now,
  });
  return redirectWithMessage(c, back, "ok_rsvp");
});

/** T-111: the right answer leaves a pass in this browser, and then the card opens as usual. */
publicRoutes.post("/u/:slug/unlock", async (c) => {
  const page = await loadVisiblePage(c);
  if (!page || page.kind !== "card" || !page.lockHash || waitsUntil(page, c.get("now")())) return c.notFound();
  const form = await parseForm(c, unlockSchema);
  const back = pagePath(page, await resolveRecipient(c, page, form?.to));
  const outcome = await tryAnswer(c, { ...page, lockHash: page.lockHash }, form?.answer ?? "");
  return outcome === "open" ? c.redirect(back, 303) : redirectWithMessage(c, back, outcome);
});

publicRoutes.post("/u/:slug/wishes", async (c) => {
  const page = await loadVisiblePage(c);
  if (!page || !page.allowWishes || waitsUntil(page, c.get("now")()) || (await isLockedFor(c, page))) return c.notFound();
  // Before the form is read, so without the guest's own address.
  if (voiceTooLarge(c)) return redirectWithMessage(c, pagePath(page, undefined), "voice_too_large");
  const form = await parseForm(c, wishFields);
  const recipient = await resolveRecipient(c, page, form?.to);
  const back = pagePath(page, recipient);
  if (!acceptsResponses(page.status)) return redirectWithMessage(c, back, "closed");
  if (!form) return redirectWithMessage(c, back, "invalid_input");
  const saved = await saveWish(c, { page, recipientId: recipient?.id ?? null, kind: "wish", form, limit: WISH_LIMIT });
  return redirectWithMessage(c, back, saved.ok ? "ok_wish" : saved.error);
});
