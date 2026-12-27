import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { createDb } from "../src/db/client";
import { cleanHostname, recordName } from "../src/domain/custom-domain";
import { countedUp } from "../src/domain/page-numbers";
import { BOX_LAYOUTS, boxPlan } from "../src/domain/photobox";
import { domainsFromEnv } from "../src/modules/domains/cloudflare-domains";
import { advanceDomains } from "../src/modules/domains/domains.repository";
import { pathOnPage } from "../src/modules/domains/serve-domain";
import { MAX_MEMBERS } from "../src/modules/members/members.repository";
import { sendQueuedEmails } from "../src/modules/notifications/notifications.repository";
import { BASE_URL, createHarness, outcome, type Harness, TEST_PASSWORD } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const NOW = "2027-01-10T03:00:00.000Z";
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
const MP3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0]);
const verified = (email: string) => h.db.prepare("UPDATE user SET email_verified = 1 WHERE email = ?").bind(email).run();
const pageId = (editor: string) => Number(editor.split("/").at(-1));

async function wedding(slug: string, { publish = true } = {}) {
  const email = `${slug}@example.com`;
  const cookie = await h.signUp(email);
  await verified(email);
  const editor = await h.createPage(cookie, "wedding", slug);
  await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi Santoso" } });
  await h.request(`${editor}/events`, { cookie, json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" } });
  if (publish) expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
  return { cookie, editor, email };
}

describe("T-114 pages managed together", () => {
  type Members = { members: { userId: string; email: string; role: string; isMe: boolean }[]; invites: { id: number; email: string }[] };
  const inviteLink = (to: string) => {
    const link = h.outbox.findLast((mail) => mail.to === to && mail.text.includes("/app/join/"))?.text.match(/\/app\/join\/([0-9a-f]{32})/)?.[1];
    if (!link) throw new Error(`no invitation mailed to ${to}`);
    return `/api/v1/invites/${link}`;
  };
  const sendMails = () => sendQueuedEmails(createDb(h.db), async (mail) => void h.outbox.push(mail), BASE_URL, NOW);
  const invite = async (editor: string, cookie: string, email: string) => {
    const done = await outcome(h.request(`${editor}/members/invites`, { cookie, json: { email } }));
    await sendMails();
    return done;
  };

  test("the invited person fills in the page, and only the owner pays and publishes", async () => {
    const { cookie, editor } = await wedding("bersama", { publish: false });
    expect(await invite(editor, cookie, "Sari@Example.com")).toBe("ok");
    const link = inviteLink("sari@example.com");
    const other = await h.signUp("orang-lain@example.com");
    // Passed on to someone else, the link opens nothing.
    expect(await outcome(h.request(link, { cookie: other }))).toBe("invite_invalid");
    expect(await outcome(h.request(link, { cookie: other, json: {} }))).toBe("invite_invalid");
    const helper = await h.signUp("sari@example.com");
    expect((await h.request(editor, { cookie: helper })).status).toBe(404);
    expect(await (await h.request(link, { cookie: helper })).json()).toMatchObject({ invitedBy: "Pemilik" });
    expect(await (await h.request(link, { cookie: helper, json: {} })).json()).toEqual({ pageId: pageId(editor) });
    expect(await outcome(h.request(link, { cookie: helper, json: {} }))).toBe("invite_invalid");
    expect(await outcome(h.request(`${editor}/people`, { cookie: helper, json: { role: "bride", fullName: "Sari Dewi" } }))).toBe("ok");
    expect((await (await h.request(editor, { cookie: helper })).json<{ isOwner: boolean }>()).isOwner).toBe(false);
    for (const [path, method] of [["publish", "POST"], ["checkout", "POST"], ["discount", "PUT"], ["domain", "PUT"], ["members/invites", "POST"], ["guest-data/delete", "POST"]] as const) expect([path, await outcome(h.request(`${editor}/${path}`, { cookie: helper, method, json: {} }))]).toEqual([path, "owner_only"]);
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");

    const { members } = await (await h.request(`${editor}/members`, { cookie: helper })).json<Members>();
    expect(members.map(({ role, isMe }) => [role, isMe])).toEqual([["owner", false], ["collaborator", true]]);
    const [owner, me] = members;
    expect(await outcome(h.request(`${editor}/members/${owner?.userId}`, { cookie: helper, method: "DELETE" }))).toBe("owner_only");
    // The owner cannot leave a page without one.
    expect((await h.request(`${editor}/members/${owner?.userId}`, { cookie, method: "DELETE" })).status).toBe(404);
    expect(await outcome(h.request(`${editor}/members/${me?.userId}`, { cookie: helper, method: "DELETE" }))).toBe("ok");
    expect((await h.request(editor, { cookie: helper })).status).toBe(404);
  });

  test("invitations have a limit, end, and can be taken back", async () => {
    h.setNow("2027-01-10T03:01:00.000Z");
    const { cookie, editor, email } = await wedding("undang", { publish: false });
    expect(await invite(editor, cookie, email)).toBe("already_member");
    expect(await invite(editor, cookie, "bukan email")).toBe("invalid_input");
    for (let n = 1; n < MAX_MEMBERS; n += 1) expect(await invite(editor, cookie, `tamu${n}@example.com`)).toBe("ok");
    expect(await invite(editor, cookie, "satu-lagi@example.com")).toBe("member_limit");
    const { invites } = await (await h.request(`${editor}/members`, { cookie })).json<Members>();
    expect(invites).toHaveLength(MAX_MEMBERS - 1);
    expect(await outcome(h.request(`${editor}/members/invites/${invites[0]?.id}`, { cookie, method: "DELETE" }))).toBe("ok");
    const [gone, late] = [await h.signUp("tamu1@example.com"), await h.signUp("tamu2@example.com")];
    expect(await outcome(h.request(inviteLink("tamu1@example.com"), { cookie: gone, json: {} }))).toBe("invite_invalid");
    h.setNow("2027-01-24T03:01:01.000Z");
    expect(await outcome(h.request(inviteLink("tamu2@example.com"), { cookie: late, json: {} }))).toBe("invite_invalid");
    h.setNow(NOW);
  });

  test("an unconfirmed account sends no email in its name", async () => {
    const cookie = await h.signUp("belum@example.com");
    const editor = await h.createPage(cookie, "wedding", "belum-yakin");
    expect(await invite(editor, cookie, "teman@example.com")).toBe("invite_confirm_email");
  });
});

describe("T-115 codes of partners", () => {
  test("a partner earns on what was paid, and sees it settled", async () => {
    await h.signUp("bos@example.com");
    await h.db.prepare("UPDATE user SET platform_role = 'super_admin' WHERE email = 'bos@example.com'").run();
    const login = await h.request("/api/v1/auth/login", { json: { email: "bos@example.com", password: TEST_PASSWORD } });
    const admin = login.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");
    const add = (code: string, values: object) => outcome(h.request("/api/v1/admin/discounts", { cookie: admin, json: { code, percent: 10, firstDay: "2027-01-01", lastDay: "2027-01-31", maxUses: null, isPublic: false, isActive: true, ...values } }));
    expect(await add("WOTERBUKA", { partner: "WO Melati", commissionPercent: 20, isPublic: true })).toBe("partner_public");
    expect(await add("TANPANAMA", { commissionPercent: 20 })).toBe("partner_missing");
    expect(await add("MELATI", { partner: "WO Melati", commissionPercent: 20 })).toBe("ok");

    const cookie = await h.signUp("klien-wo@example.com");
    const editor = await h.createPage(cookie, "wedding", "klien-wo", { isPaid: false });
    await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi" } });
    await h.request(`${editor}/events`, { cookie, json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" } });
    expect(await outcome(h.request(`${editor}/discount`, { cookie, method: "PUT", json: { code: "melati" } }))).toBe("ok");
    const { bill } = await (await h.request(editor, { cookie })).json<{ bill: { totalAmount: number } }>();
    h.respondToPayments(({ init }) => {
      const sent = JSON.parse(String(init?.body)) as { amount: number; external_id: string };
      return Response.json({ id: "inv_mitra", external_id: sent.external_id, status: "PENDING", total_amount: sent.amount, checkout_url: "https://pay.example.test/c", expires_at: "2027-01-10T04:00:00.000Z" }, { status: 201 });
    });
    expect(await outcome(h.request(`${editor}/checkout`, { cookie, json: { totalAmount: bill.totalAmount, currency: "IDR" } }))).toBe("ok");
    const earned = Math.floor((bill.totalAmount * 20) / 100);
    const partners = async () => (await (await h.request("/api/v1/admin/discounts/partners", { cookie: admin })).json<{ partners: { id: number; partner: string }[] }>()).partners;
    // Nothing is owed for an order nobody paid.
    expect(JSON.stringify(await partners())).not.toContain(String(earned));
    await h.db.prepare("UPDATE orders SET status = 'paid', paid_at = ? WHERE provider_ref = 'inv_mitra'").bind(NOW).run();
    const [melati] = await partners();
    expect(melati?.partner).toBe("WO Melati");
    expect(JSON.stringify(melati)).toContain(String(earned));
    expect((await h.request("/api/v1/admin/discounts/partners", { cookie })).status).toBe(404);
  });
});

describe("T-116 free photos", () => {
  const photo = { id: 7, width: 4000, height: 3000, photographer: "Ana", url: "https://www.pexels.com/photo/7/", alt: "Bunga", src: { medium: "https://images.pexels.com/photos/7/m.jpg", large2x: "https://images.pexels.com/photos/7/l.jpg" } };

  test("a photo is found, credited, and kept with the account once chosen", async () => {
    h.respondOutside(({ url }) => (url.includes("/search") ? Response.json({ photos: [photo], next_page: "x" }) : url.includes("/v1/photos/7") ? Response.json(photo) : url === photo.src.large2x ? new Response(JPEG) : new Response(null, { status: 404 })));
    const cookie = await h.signUp("stok@example.com");
    expect((await h.request("/api/v1/stock?query=bunga")).status).toBe(401);
    expect(await outcome(h.request("/api/v1/stock?query=b", { cookie }))).toBe("invalid_input");
    const found = await (await h.request("/api/v1/stock?query=bunga", { cookie })).json();
    expect(found).toEqual({ photos: [{ id: 7, width: 4000, height: 3000, by: "Ana", url: photo.url, alt: "Bunga", preview: photo.src.medium }], hasMore: true });
    const calls = h.outsideCalls.length;
    await h.request("/api/v1/stock?query=Bunga", { cookie });
    expect(h.outsideCalls).toHaveLength(calls);
    const taken = await (await h.request("/api/v1/stock", { cookie, json: { id: 7 } })).json<{ storageKey: string; width: number; height: number }>();
    expect(taken).toMatchObject({ width: 1733, height: 1300 });
    expect(await h.media.get(`asset/${taken.storageKey}`)).not.toBeNull();
    expect(await outcome(h.request("/api/v1/stock", { cookie, json: { id: 8 } }))).toBe("stock_unavailable");
  });

  test("an answer that points anywhere else is not followed", async () => {
    h.respondOutside(({ url }) => (url.includes("/v1/photos/") ? Response.json({ ...photo, src: { ...photo.src, large2x: "http://169.254.169.254/latest" } }) : new Response(JPEG)));
    const cookie = await h.signUp("stok-jahat@example.com");
    expect(await outcome(h.request("/api/v1/stock", { cookie, json: { id: 7 } }))).toBe("stock_unavailable");
    expect(h.outsideCalls.some(({ url }) => url.includes("169.254"))).toBe(false);
  });
});

describe("T-117 photobox", () => {
  test("every shot has its own place inside the print", () => {
    for (const layout of Object.values(BOX_LAYOUTS)) {
      const { places, height, footer } = boxPlan(layout);
      expect(places).toHaveLength(layout.shots);
      expect(new Set(places.map(({ x, y }) => `${x} ${y}`)).size).toBe(layout.shots);
      for (const { x, y, width: w, height: tall } of places) {
        expect(x + w).toBeLessThanOrEqual(layout.width);
        expect(y + tall).toBeLessThanOrEqual(footer.y + 0.001);
      }
      expect(height).toBeGreaterThan(footer.y);
    }
  });

  test("it stands with the album, with the day of the party on the print", async () => {
    const { cookie, editor } = await wedding("foto-box");
    await h.request(`${editor}/extras`, { cookie, method: "PUT", json: { extras: ["album"] } });
    const html = await (await h.request("/photos/foto-box")).text();
    expect(html).toContain("data-photobox");
    expect(html).toContain('data-day="Sabtu, 13 Februari 2027"');
  });
});

describe("T-118 the year in numbers", () => {
  test("numbers count up in the same writing", () => {
    expect(["1.204", "365", "98%", "∞"].map((value) => countedUp(value, 0))).toEqual(["0", "0", "0%", "∞"]);
    expect(countedUp("1.204", 0.5)).toBe("602");
    expect(countedUp("12.040", 0.5)).toBe("6.020");
    expect(countedUp("1.204", 1)).toBe("1.204");
  });

  test("a card in this format shows them, and no other format keeps them", async () => {
    const cookie = await h.signUp("rekap@example.com");
    const editor = await h.createPage(cookie, "birthday_card", "rekap");
    const add = () => h.request(`${editor}/numbers`, { cookie, json: { value: "365", label: "hari bersama kamu" } });
    expect((await add()).status).toBe(404);
    await h.db.prepare("UPDATE pages SET format = 'wrapped', title = 'Rani', sender_name = 'Dito', message = 'Hai' WHERE slug = 'rekap'").run();
    expect(await outcome(add())).toBe("ok");
    expect(await outcome(h.request(`${editor}/numbers`, { cookie, json: { value: "1234567890123", label: "x" } }))).toBe("invalid_input");
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
    const html = await (await h.request("/u/rekap")).text();
    expect(html).toContain("365");
    expect(html).toContain("hari bersama kamu");
  });
});

describe("T-120 a song of their own", () => {
  const song = (bytes: Uint8Array, values: Record<string, string>) => {
    const body = new FormData();
    for (const [name, value] of Object.entries(values)) body.set(name, value);
    body.set("file", new File([bytes], "lagu.mp3"));
    return body;
  };
  type Tracks = { musicTrackId: number | null; tracks: { id: number; title: string; isOwn: boolean; storageKey: string }[] };

  test("only with the right to use it, only on this page, and gone when deleted", async () => {
    const { cookie, editor } = await wedding("lagu-sendiri", { publish: false });
    const upload = (bytes: Uint8Array, values: Record<string, string>) => outcome(h.request(`${editor}/music/file`, { cookie, multipart: song(bytes, values) }));
    expect(await upload(MP3, { title: "Lagu kita" })).toBe("invalid_input");
    expect(await upload(JPEG.slice(4), { title: "Lagu kita", hasRights: "on" })).toBe("music_type");
    expect(await upload(MP3, { title: "Lagu kita", hasRights: "on" })).toBe("ok");
    const load = async () => (await h.request(editor, { cookie })).json<Tracks>();
    const first = await load();
    const own = first.tracks.find(({ isOwn }) => isOwn);
    expect(own?.title).toBe("Lagu kita");
    expect(first.musicTrackId).toBe(own?.id ?? 0);
    expect((await h.request(`/music/${own?.storageKey}`)).status).toBe(200);

    const other = await wedding("lagu-orang", { publish: false });
    expect((await (await h.request(other.editor, { cookie: other.cookie })).json<Tracks>()).tracks.some(({ isOwn }) => isOwn)).toBe(false);
    expect((await h.request(`${other.editor}/music`, { cookie: other.cookie, method: "PUT", json: { trackId: own?.id } })).status).toBe(404);

    expect(await upload(MP3, { title: "Lagu baru", hasRights: "on" })).toBe("ok");
    expect(await h.media.get(`music/${own?.storageKey}`)).toBeNull();
    expect(await outcome(h.request(`${editor}/music/file`, { cookie, method: "DELETE" }))).toBe("ok");
    expect(await load()).toMatchObject({ musicTrackId: null });
    expect((await load()).tracks.some(({ isOwn }) => isOwn)).toBe(false);
  });
});

describe("T-119 a domain of their own", () => {
  test("only a name that someone can own", () => {
    const clean = (input: string) => cleanHostname(input, "wrenletters.online");
    expect(clean(" HTTPS://WWW.RinaDito.com/undangan?x=1 ")).toBe("www.rinadito.com");
    expect(clean("bücher.de")).toBe("xn--bcher-kva.de");
    for (const bad of ["", "localhost", "127.0.0.1", "[::1]", "a_b.com", "-a.com", "wrenletters.online", "www.wrenletters.online", "x.local", "rina dito.com", "a@b.com"]) expect([bad, clean(bad)]).toEqual([bad, null]);
    expect(["rinadito.com", "www.rinadito.com", "www.rinadito.my.id", "rinadito.co.id"].map(recordName)).toEqual(["@", "www", "www", "@"]);
  });

  test("a path leads to this page or nowhere", () => {
    const code = "a".repeat(12);
    expect(pathOnPage("/", "rina")).toBe("/u/rina");
    expect(pathOnPage("/u/rina/rsvp", "rina")).toBe("/u/rina/rsvp");
    expect(pathOnPage("/photos", "rina")).toBe("/photos/rina");
    for (const path of ["/u/rina2", "/u/lain", "/app/login", "/api/v1/pages", "/admin", "/login", `/u/lain/${code}`]) expect([path, pathOnPage(path, "rina")]).toEqual([path, null]);
  });

  const HOST = "www.rinadito.com";
  type Domain = { isAvailable: boolean; domain: { hostname: string; state: string; isPaid: boolean; record: { name: string; target: string } } | null };
  const set = (editor: string, cookie: string, hostname: string) => outcome(h.request(`${editor}/domain`, { cookie, method: "PUT", json: { hostname } }));
  const load = async (editor: string, cookie: string) => (await h.request(`${editor}/domain`, { cookie })).json<Domain>();
  const on = (host: string, path: string, init: Parameters<Harness["request"]>[1] = {}) => h.request(path, { ...init, headers: { "x-page-host": host, ...init.headers } });
  const pay = (slug: string) => h.db.prepare("UPDATE pages SET granted_items = json_set(granted_items, '$.domain', 1) WHERE slug = ?").bind(slug).run();

  test("from typing it in to guests on it", async () => {
    let state = "pending";
    const removed: string[] = [];
    h.respondOutside(({ url, init }) => {
      expect(url).toStartWith("https://api.cloudflare.com/client/v4/zones/zone1/custom_hostnames");
      if (init?.method === "DELETE") return removed.push(url.split("/").at(-1) ?? ""), Response.json({});
      return Response.json({ result: { id: "remote1", status: state, ssl: { status: state } } });
    });
    const before = h.outsideCalls.length;
    const { cookie, editor } = await wedding("rina-dito");
    expect(await set(editor, cookie, "localhost")).toBe("domain_invalid");
    // Typed in by someone who does not pay, a domain is not held.
    const squatter = await wedding("penyerobot");
    expect(await set(squatter.editor, squatter.cookie, HOST)).toBe("ok");
    expect(await set(editor, cookie, HOST)).toBe("ok");
    expect((await load(squatter.editor, squatter.cookie)).domain).toBeNull();
    expect((await load(editor, cookie)).domain).toEqual({ hostname: HOST, state: "waiting", isPaid: false, record: { name: "www", target: "pages.example.net" } });
    expect(h.outsideCalls).toHaveLength(before);
    const { bill } = await (await h.request(editor, { cookie })).json<{ bill: { lines: { code: string }[] } }>();
    expect(bill.lines.map(({ code }) => code)).toEqual(["domain"]);

    await pay("rina-dito");
    expect((await load(editor, cookie)).domain).toMatchObject({ state: "waiting", isPaid: true });
    expect(await set(squatter.editor, squatter.cookie, HOST)).toBe("domain_taken");
    state = "active";
    const domains = domainsFromEnv(h.env, h.outsideFetch);
    if (!domains) throw new Error("not set up");
    await advanceDomains(createDb(h.db), domains, NOW);
    expect((await load(editor, cookie)).domain?.state).toBe("active");
    expect((await (await h.request(editor, { cookie })).json<{ page: { publicUrl: string } }>()).page.publicUrl).toBe(`https://${HOST}/`);
    await h.request(`${editor}/recipients`, { cookie, json: { name: "Tante Mia", phone: "", country: "ID" } });
    const { recipients } = await (await h.request(`${editor}/recipients`, { cookie })).json<{ recipients: { link: string }[] }>();
    const link = new URL(recipients[0]?.link ?? "");
    expect(link.host).toBe(HOST);

    const page = await on(HOST, "/");
    expect(page.status).toBe(200);
    expect(page.headers.get("strict-transport-security")).toBeNull();
    expect(await page.text()).toContain("Budi Santoso");
    expect(await (await on(HOST, link.pathname + link.search)).text()).toContain("Tante Mia");
    for (const path of ["/app/login", "/u/penyerobot", "/api/v1/pages"]) {
      const away = await on(HOST, path);
      expect([path, away.status, away.headers.get("location")]).toEqual([path, 302, `${BASE_URL}${path}`]);
    }
    const wish = { name: "Mia", message: "Selamat ya" };
    const answer = await on(HOST, "/u/rina-dito/wishes", { form: wish, origin: `https://${HOST}` });
    expect(answer.status).toBeLessThan(400);
    expect((await on(HOST, "/u/rina-dito/wishes", { form: wish, origin: "https://jahat.example" })).status).toBe(403);
    expect((await on("lain.example.com", "/")).headers.get("location")).toBe(`${BASE_URL}/`);

    expect(await outcome(h.request(`${editor}/domain`, { cookie, method: "DELETE" }))).toBe("ok");
    expect(removed).toEqual(["remote1"]);
    expect((await on(HOST, "/")).status).toBe(302);
  });

  test("without the keys nothing of it shows", async () => {
    const { CUSTOM_DOMAIN_TOKEN: token } = h.env;
    delete h.env.CUSTOM_DOMAIN_TOKEN;
    try {
      const { cookie, editor } = await wedding("tanpa-domain", { publish: false });
      expect(await load(editor, cookie)).toEqual({ isAvailable: false, domain: null });
      expect(await set(editor, cookie, HOST)).toBe("domain_unavailable");
      expect(await (await h.visit("/pricing?lang=id")).text()).not.toContain('data-bill-extra="domain"');
    } finally {
      if (token) h.env.CUSTOM_DOMAIN_TOKEN = token;
    }
  });
});
