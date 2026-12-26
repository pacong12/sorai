import { type Context, Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { renderSVG } from "uqr";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { parseForm, redirectWithMessage } from "../../lib/http";
import { saltedHash } from "../../lib/salted-hash";
import { DeskGuestView, DeskSignIn, DeskView } from "../../views/checkin/desk";
import { isThrottled, recordAttempts, type ThrottleKey } from "../auth/auth-throttle";
import { resolveSiteLocale } from "../marketing/site-locale";
import { extraPaid } from "../payments/billing.repository";
import { findPageBySlug, type PageRow } from "../pages/pages.repository";
import { countRecipients } from "../recipients/recipients.repository";
import { checkInGuest, findDeskGuest, listCheckedIn, searchDeskGuests, summarize, undoCheckIn } from "./checkin.repository";
import { deskCookieName, deskPassValid, issueDeskPass } from "./desk-session";

const pinSchema = z.object({ pin: z.string().regex(/^\d{6}$/) });
const paxSchema = z.object({ pax: z.coerce.number().int().min(1).max(20) });
const CODE = /^[A-Z0-9]{8}$/;

export const pinHashFor = (pin: string, pageId: number, salt: string) => saltedHash(pin, `${salt}:checkin:${pageId}`);
export const deskPath = (slug: string) => `/c/${slug}`;

type DeskEnv = AppEnv & { Variables: AppEnv["Variables"] & { deskPage: PageRow } };

/** F-26: only a published invitation that paid for check-in has a desk and guest QR codes. */
async function checkinPage(c: Context<DeskEnv>): Promise<PageRow | undefined> {
  const page = await findPageBySlug(c.get("db"), c.req.param("slug") ?? "");
  if (!page || page.kind !== "invitation" || page.status !== "published") return undefined;
  return (await extraPaid(c.get("db"), page, "checkin")) ? page : undefined;
}

export const deskRoutes = new Hono<DeskEnv>();

deskRoutes.get("/:slug/:code/qr", async (c) => {
  const page = await checkinPage(c);
  const code = c.req.param("code");
  if (!page || !CODE.test(code) || !(await findDeskGuest(c.get("db"), page.id, code))) return c.notFound();
  const target = new URL(`${deskPath(page.slug)}/${code}`, c.env.BASE_URL).toString();
  return c.body(renderSVG(target, { border: 2 }), 200, {
    "Content-Type": "image/svg+xml",
    "Cache-Control": "private, max-age=3600",
    "X-Content-Type-Options": "nosniff",
  });
});

deskRoutes.use("/:slug/*", async (c, next) => {
  const page = await checkinPage(c);
  if (!page || !page.checkinPinHash) return c.notFound();
  c.set("deskPage", page);
  await next();
});
deskRoutes.use("/:slug", async (c, next) => {
  const page = await checkinPage(c);
  if (!page || !page.checkinPinHash) return c.notFound();
  c.set("deskPage", page);
  await next();
});

const signedIn = (c: Context<DeskEnv>) => {
  const page = c.get("deskPage");
  return deskPassValid(c.env.BETTER_AUTH_SECRET, page.id, page.checkinPinHash, getCookie(c, deskCookieName(page.id)), c.get("now")());
};

deskRoutes.post("/:slug/login", async (c) => {
  const page = c.get("deskPage");
  const base = deskPath(page.slug);
  const db = c.get("db");
  const now = c.get("now")();
  const salt = c.env.IP_HASH_SALT;
  const keys: ThrottleKey[] = [
    { scope: "checkin_pin", keyHash: await saltedHash(`${page.id}:${c.req.header("cf-connecting-ip") ?? "unknown"}`, salt) },
    { scope: "checkin_page", keyHash: await saltedHash(String(page.id), salt) },
  ];
  if (await isThrottled(db, keys, now)) return redirectWithMessage(c, base, "checkin_locked");
  const form = await parseForm(c, pinSchema);
  if (!form || (await pinHashFor(form.pin, page.id, salt)) !== page.checkinPinHash) {
    await recordAttempts(db, keys, now);
    return redirectWithMessage(c, base, "checkin_pin_wrong");
  }
  const pass = await issueDeskPass(c.env.BETTER_AUTH_SECRET, page.id, page.checkinPinHash ?? "", now);
  setCookie(c, deskCookieName(page.id), pass.value, {
    path: base,
    httpOnly: true,
    secure: c.env.BASE_URL.startsWith("https://"),
    sameSite: "Lax",
    maxAge: pass.maxAge,
  });
  return c.redirect(base, 303);
});

deskRoutes.post("/:slug/logout", (c) => {
  const page = c.get("deskPage");
  deleteCookie(c, deskCookieName(page.id), { path: deskPath(page.slug) });
  return c.redirect(deskPath(page.slug), 303);
});

deskRoutes.get("/:slug", async (c) => {
  const page = c.get("deskPage");
  const base = deskPath(page.slug);
  const flash = c.req.query("msg");
  if (!(await signedIn(c))) return c.html(<DeskSignIn locale={resolveSiteLocale(c)} pageTitle={page.title || page.slug} action={`${base}/login`} flash={flash} />);
  const db = c.get("db");
  const query = (c.req.query("q") ?? "").trim().slice(0, 80);
  const [total, arrived, results] = await Promise.all([
    countRecipients(db, page.id),
    listCheckedIn(db, page.id),
    query ? searchDeskGuests(db, page.id, query) : Promise.resolve([]),
  ]);
  return c.html(<DeskView locale={resolveSiteLocale(c)} pageTitle={page.title || page.slug} base={base} summary={summarize(total, arrived)} query={query} results={results} flash={flash} />);
});

async function deskGuest(c: Context<DeskEnv>) {
  const code = c.req.param("code") ?? "";
  return CODE.test(code) ? findDeskGuest(c.get("db"), c.get("deskPage").id, code) : undefined;
}

// A guest QR opened by someone without the desk PIN lands on the PIN form, never on guest details.
deskRoutes.get("/:slug/:code", async (c) => {
  const base = deskPath(c.get("deskPage").slug);
  if (!(await signedIn(c))) return c.redirect(base, 303);
  const guest = await deskGuest(c);
  if (!guest) return redirectWithMessage(c, base, "checkin_guest_unknown");
  return c.html(<DeskGuestView locale={resolveSiteLocale(c)} base={base} guest={guest} flash={c.req.query("msg")} />);
});

deskRoutes.post("/:slug/:code", async (c) => {
  const page = c.get("deskPage");
  const base = deskPath(page.slug);
  if (!(await signedIn(c))) return c.redirect(base, 303);
  const guest = await deskGuest(c);
  const form = await parseForm(c, paxSchema);
  if (!guest) return redirectWithMessage(c, base, "checkin_guest_unknown");
  if (!form) return redirectWithMessage(c, `${base}/${guest.code}`, "invalid_input");
  await checkInGuest(c.get("db"), page.id, guest.id, form.pax, c.get("now")());
  return redirectWithMessage(c, base, "ok_checked_in");
});

deskRoutes.post("/:slug/:code/undo", async (c) => {
  const page = c.get("deskPage");
  const base = deskPath(page.slug);
  if (!(await signedIn(c))) return c.redirect(base, 303);
  const guest = await deskGuest(c);
  if (!guest) return redirectWithMessage(c, base, "checkin_guest_unknown");
  await undoCheckIn(c.get("db"), page.id, guest.id);
  return redirectWithMessage(c, `${base}/${guest.code}`, "ok_checkin_undone");
});
