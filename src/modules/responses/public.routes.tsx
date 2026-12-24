import { type Context, Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { acceptsResponses, isPubliclyVisible } from "../../domain/page-rules";
import { isRecipientCode } from "../../domain/recipient-code";
import { optionalText, requiredText } from "../../lib/form-fields";
import { parseForm, redirectWithMessage } from "../../lib/http";
import { saltedHash } from "../../lib/salted-hash";
import { PublicPageView, type Viewer } from "../../views/public/page-view";
import { findPageBySlug, loadPageContent, type PageRow } from "../pages/pages.repository";
import { findRecipientByCode, markOpened, type RecipientRow } from "../recipients/recipients.repository";
import { addWish, countWishesSince, listWishes, saveRsvp } from "./responses.repository";

const DEFAULT_PAX_QUOTA = 2;
const MAX_PAX = 10;
const WISH_LIMIT = 5;
const WISH_WINDOW_MS = 10 * 60 * 1000;

const rsvpSchema = z.object({
  to: optionalText(8),
  name: optionalText(80),
  attendance: z.enum(["yes", "no", "maybe"]),
  pax: z.coerce.number().int().min(1).max(MAX_PAX).default(1),
});
const wishSchema = z.object({ to: optionalText(8), name: requiredText(80), message: requiredText(500) });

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
  return recipient ? `/u/${page.slug}?to=${recipient.code}` : `/u/${page.slug}`;
}

publicRoutes.get("/u/:slug", async (c) => {
  const page = await loadVisiblePage(c);
  if (!page) return c.notFound();
  const db = c.get("db");
  const recipient = await resolveRecipient(c, page, c.req.query("to"));
  if (recipient && !recipient.openedAt) await markOpened(db, recipient.id, c.get("now")());
  const [content, wishes] = await Promise.all([
    loadPageContent(db, page.id),
    page.allowWishes ? listWishes(db, page.id, { includeHidden: false }) : Promise.resolve([]),
  ]);
  const viewer: Viewer = {
    recipientName: recipient?.name ?? null,
    recipientCode: recipient?.code ?? null,
    paxQuota: recipient?.paxQuota ?? DEFAULT_PAX_QUOTA,
  };
  return c.html(
    <PublicPageView
      page={page}
      content={content}
      wishes={wishes}
      viewer={viewer}
      acceptsResponses={acceptsResponses(page.status)}
      showWatermark
      formAction={`/u/${page.slug}`}
      flash={c.req.query("msg")}
    />,
  );
});

publicRoutes.post("/u/:slug/rsvp", async (c) => {
  const page = await loadVisiblePage(c);
  if (!page || page.kind !== "invitation") return c.notFound();
  const form = await parseForm(c, rsvpSchema);
  const recipient = await resolveRecipient(c, page, form?.to);
  const back = pagePath(page, recipient);
  if (!acceptsResponses(page.status)) return redirectWithMessage(c, back, "closed");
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
    now: c.get("now")(),
  });
  return redirectWithMessage(c, back, "ok_rsvp");
});

publicRoutes.post("/u/:slug/wishes", async (c) => {
  const page = await loadVisiblePage(c);
  if (!page || !page.allowWishes) return c.notFound();
  const db = c.get("db");
  const form = await parseForm(c, wishSchema);
  const recipient = await resolveRecipient(c, page, form?.to);
  const back = pagePath(page, recipient);
  if (!acceptsResponses(page.status)) return redirectWithMessage(c, back, "closed");
  if (!form) return redirectWithMessage(c, back, "invalid_input");
  const now = c.get("now")();
  const ipHash = await saltedHash(c.req.header("cf-connecting-ip") ?? "unknown", c.env.IP_HASH_SALT);
  const since = new Date(Date.parse(now) - WISH_WINDOW_MS).toISOString();
  if ((await countWishesSince(db, ipHash, since)) >= WISH_LIMIT) return redirectWithMessage(c, back, "rate_limited");
  await addWish(db, { pageId: page.id, recipientId: recipient?.id ?? null, name: form.name, message: form.message, ipHash, now });
  return redirectWithMessage(c, back, "ok_wish");
});
