import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { billFor, normalTotal } from "../src/domain/billing";
import { bestOf, isRunning, readCode, reducedPrices } from "../src/domain/discounts";
import { signWebhook } from "../src/modules/payments/nyecan";
import { createHarness, outcome, previewOf, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
let admin = "";
let support = "";
beforeAll(async () => {
  h = await createHarness();
  admin = await staff("super@example.com", "super_admin");
  support = await staff("bantuan@example.com", "support_admin");
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const NOW = "2027-01-10T03:00:00.000Z";

async function staff(email: string, role: string) {
  const cookie = await h.signUp(email);
  await h.db.prepare("UPDATE user SET platform_role = ? WHERE email = ?").bind(role, email).run();
  return cookie;
}

const RUNNING = { firstDay: "2027-01-01", lastDay: "2027-01-20", maxUses: null as number | null, isPublic: false, isActive: true };
const add = (code: string, percent: number, more: Partial<typeof RUNNING> = {}, cookie = admin) => outcome(h.request("/api/v1/admin/discounts", { cookie, json: { code, percent, ...RUNNING, ...more } }));
type Row = { id: number; code: string; percent: number; uses: number } & typeof RUNNING;
const listed = async () => (await (await h.request("/api/v1/admin/discounts", { cookie: support })).json<{ discounts: Row[] }>()).discounts;
const stopAll = () => h.db.prepare("UPDATE discounts SET is_active = 0").run();

async function card(slug: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "birthday_card", slug, { isPaid: false });
  const { page } = await (await h.request(editor, { cookie })).json<{ page: { lockVersion: number } }>();
  await h.request(`${editor}/details`, { cookie, method: "PUT", json: { lockVersion: page.lockVersion, title: "Selamat", senderName: "Dewi", message: "Semoga harimu indah", openingText: "", closingText: "" } });
  // The card itself is free (T-133); taking our name off is what there is to pay for.
  await h.request(`${editor}/extras`, { cookie, method: "PUT", json: { extras: ["unbranded"] } });
  const load = async () => (await h.request(editor, { cookie })).json<{ bill: { lines: { code: string; quantity: number; unitAmount: number }[]; totalAmount: number }; prices: { unbranded: number }; normalPrices: { unbranded: number }; discount: { code: string; percent: number } | null }>();
  const apply = (code: string) => outcome(h.request(`${editor}/discount`, { cookie, method: "PUT", json: { code } }));
  return { cookie, editor, load, apply };
}

describe("T-098 discount rules", () => {
  const prices = { invitation: 35_000, card: 15_000, photo: 1_005, music: 10_000, theme: 10_000, theme3d: 15_000, recipients: 15_000, checkin: 30_000, album: 30_000, domain: 50_000, video: 10_000, bundle: 69_000, unbranded: 15_000, currency: "IDR" } as const;

  test("the bill and the crossed-out price list agree to the rupiah", () => {
    for (const percent of [5, 15, 33, 50, 90]) {
      const now = reducedPrices(prices, percent);
      const bill = billFor({ invitation: 1, photo: 7 }, {}, prices, percent);
      expect(bill.totalAmount).toBe(now.invitation + 7 * now.photo);
      expect(bill.lines.at(-1)?.code).toBe("discount");
      expect(normalTotal(bill.lines)).toBe(35_000 + 7 * 1_005);
    }
  });

  test("a bill never falls below what the gateway takes, and nothing to pay stays nothing", () => {
    expect(billFor({ photo: 1 }, {}, prices, 90).totalAmount).toBe(1_000);
    expect(billFor({ photo: 2 }, {}, { ...prices, photo: 150, currency: "USD" }, 50).totalAmount).toBe(200);
    expect(billFor({}, {}, prices, 50)).toEqual({ lines: [], totalAmount: 0, currency: "IDR" });
  });

  test("the last day lasts until it is over everywhere", () => {
    const period = { firstDay: "2027-01-10", lastDay: "2027-01-12" };
    expect(isRunning(period, "2027-01-09T16:59:59.000Z")).toBe(false);
    expect(isRunning(period, "2027-01-09T17:00:00.000Z")).toBe(true);
    expect(isRunning(period, "2027-01-13T11:59:59.000Z")).toBe(true);
    expect(isRunning(period, "2027-01-13T12:00:00.000Z")).toBe(false);
  });

  test("codes are read as people type them, and only the largest discount counts", () => {
    expect(readCode(" hunt-50 ")).toBe("HUNT50");
    const sale = { id: 1, code: "SALE", percent: 20, lastDay: "2027-01-20", isPublic: true };
    expect(bestOf([sale, { ...sale, id: 2, percent: 30 }])?.id).toBe(2);
    expect(bestOf([])).toBeNull();
  });
});

describe("T-098 discount codes", () => {
  test("only a super admin makes them, within limits", async () => {
    expect(await add("DILARANG", 20, {}, support)).toBe("forbidden");
    expect(await add("GRATIS", 100)).toBe("invalid_input");
    expect(await add("AB", 20)).toBe("invalid_input");
    expect(await add("TERBALIK", 20, { lastDay: "2026-12-01" })).toBe("discount_period");
    expect(await add("SELAMANYA", 20, { isPublic: true, lastDay: "2027-12-31" })).toBe("sale_too_long");
    expect(await add("hunt-50", 50)).toBe("ok");
    expect(await add("HUNT50", 20)).toBe("discount_taken");
    expect((await listed()).map(({ code }) => code)).toEqual(["HUNT50"]);
    const log = await h.db.prepare("SELECT entity_id AS code FROM audit_logs WHERE action = 'discount.create'").all<{ code: string }>();
    expect(log.results.map(({ code }) => code)).toEqual(["HUNT50"]);
  });

  test("a code lowers the bill until it is taken off or ends", async () => {
    const { apply, load } = await card("kode-kartu");
    const before = (await load()).bill.totalAmount;
    expect(await apply("SALAH1")).toBe("discount_invalid");
    expect(await apply("hunt50")).toBe("ok");
    const during = await load();
    expect(during.bill.totalAmount).toBe(before - Math.floor(before / 2));
    expect(during.discount).toMatchObject({ code: "HUNT50", percent: 50 });
    expect(during.prices.unbranded).toBeLessThan(during.normalPrices.unbranded);
    expect(await apply("")).toBe("ok");
    expect((await load()).bill.totalAmount).toBe(before);
    expect(await apply("HUNT50")).toBe("ok");
    h.setNow("2027-01-21T12:00:00.000Z");
    try {
      expect(await apply("HUNT50")).toBe("discount_invalid");
      expect((await load()).bill.totalAmount).toBe(before);
    } finally {
      h.setNow(NOW);
    }
  });

  test("codes cannot be guessed without end", async () => {
    const { apply } = await card("kode-tebak");
    for (let n = 10; n < 20; n += 1) expect(await apply(`TEBAK${n}`)).toBe("discount_invalid");
    expect(await apply("HUNT50")).toBe("discount_locked");
  });

  test("the reduced amount is what the gateway asks; a used code runs out and stays in the books", async () => {
    expect(await add("SEKALI", 40, { maxUses: 1 })).toBe("ok");
    const { cookie, editor, apply, load } = await card("kode-bayar");
    const other = await card("kode-kedua");
    const full = (await load()).bill.totalAmount;
    expect(await apply("SEKALI")).toBe("ok");
    expect(await other.apply("SEKALI")).toBe("ok");
    const total = (await load()).bill.totalAmount;
    expect(total).toBeLessThan(full);
    h.respondToPayments(({ init }) => {
      const sent = JSON.parse(String(init?.body)) as { amount: number; external_id: string };
      return Response.json({ id: "inv_diskon", external_id: sent.external_id, status: "PENDING", total_amount: sent.amount + 7, checkout_url: "https://pay.example.test/c", expires_at: "2027-01-10T04:00:00.000Z" }, { status: 201 });
    });
    expect(await outcome(h.request(`${editor}/checkout`, { cookie, json: { totalAmount: full, currency: "IDR" } }))).toBe("bill_changed");
    expect(await outcome(h.request(`${editor}/checkout`, { cookie, json: { totalAmount: total, currency: "IDR" } }))).toBe("ok");
    expect(JSON.parse(String(h.paymentCalls.at(-1)?.init?.body)).amount).toBe(total);
    const order = await h.db.prepare("SELECT public_id AS publicId FROM orders WHERE provider_ref = 'inv_diskon'").first<{ publicId: string }>();
    const raw = JSON.stringify({ event: "invoice.paid", data: { id: "inv_diskon", external_id: order?.publicId, status: "PAID", total_amount: total + 7 } });
    const stamp = String(Date.parse(NOW) / 1000);
    const sent = await h.request("/api/payments/webhook/nyecan", { raw, origin: null, headers: { "Content-Type": "application/json", "X-Timestamp": stamp, "X-Signature": await signWebhook(h.env.NYECAN_WEBHOOK_SECRET ?? "", stamp, raw), "X-Event-Id": "evt_diskon" } });
    expect(await sent.json()).toEqual({ result: "fulfilled" });
    expect((await h.db.prepare("SELECT status FROM pages WHERE slug = 'kode-bayar'").first<{ status: string }>())?.status).toBe("published");
    expect((await load()).bill.totalAmount).toBe(0);
    expect((await other.load()).bill.totalAmount).toBe(full);
    const used = (await listed()).find(({ code }) => code === "SEKALI");
    expect(used?.uses).toBe(1);
    expect(await outcome(h.request(`/api/v1/admin/discounts/${used?.id}`, { cookie: admin, method: "DELETE" }))).toBe("discount_used");
    const csv = await (await h.request("/api/v1/admin/payments.csv", { cookie: admin })).text();
    expect(csv).toContain("Diskon");
  });

  test("a sale crosses out the normal price for everyone, only while it runs", async () => {
    await stopAll();
    const pages = ["/pricing?lang=en", "/?lang=en", "/catalog/wedding?lang=en", "/catalog/wedding/invitation-wayang?lang=en"];
    for (const path of pages) expect(await (await h.visit(path)).text()).not.toContain("<s>");
    expect(await add("PROMO", 25, { isPublic: true })).toBe("ok");
    for (const path of pages) {
      const html = await (await h.visit(path)).text();
      expect(html).toContain("<s>");
      expect(html).toContain("25% off until January 20, 2027");
      expect(html).not.toContain("PROMO<");
    }
    const { load } = await card("promo-kartu");
    const { bill, normalPrices } = await load();
    expect(bill.totalAmount).toBe(normalPrices.unbranded - Math.floor(normalPrices.unbranded / 4));
    await stopAll();
    expect(await (await h.visit("/pricing?lang=en")).text()).not.toContain("<s>");
    const promo = (await listed()).find(({ code }) => code === "PROMO");
    expect(await outcome(h.request(`/api/v1/admin/discounts/${promo?.id}`, { cookie: admin, method: "DELETE" }))).toBe("ok");
  });
});

describe("T-099 reviews", () => {
  const TEXT = "Tamu kami senang, dan daftar hadirnya langsung rapi.";
  const write = (cookie: string, json: object) => outcome(h.request("/api/v1/account/review?lang=id", { cookie, method: "PUT", json: { name: "Rina & Dimas", text: TEXT, mayPublish: true, ...json } }));
  const landing = async () => (await h.visit("/?lang=id")).text();
  type Listed = { id: number; text: string; updatedAt: string; isShown: boolean };
  const all = async () => (await (await h.request("/api/v1/admin/reviews", { cookie: support })).json<{ reviews: Listed[] }>()).reviews;
  const show = (review: Listed | undefined, isShown: boolean) => outcome(h.request(`/api/v1/admin/reviews/${review?.id}/shown`, { cookie: support, json: { isShown, updatedAt: review?.updatedAt } }));

  test("only customers with a page of their own, with consent, and read before it is shown", async () => {
    const cookie = await h.signUp("ulasan@example.com");
    expect(await write(cookie, {})).toBe("review_not_yet");
    const editor = await h.createPage(cookie, "birthday_card", "ulasan-kartu");
    await h.db.prepare("UPDATE pages SET status = 'published', published_at = ? WHERE slug = 'ulasan-kartu'").bind(NOW).run();
    expect(editor).toContain("/pages/");
    expect(await write(cookie, { mayPublish: false })).toBe("invalid_input");
    expect(await write(cookie, { text: "Bagus" })).toBe("invalid_input");
    expect(await write(cookie, { text: `${TEXT} <script>x</script>` })).toBe("ok");
    expect(await landing()).not.toContain("Kata mereka");

    const [read] = await all();
    // Changed after it was read: the old approval does not count for the new words.
    h.setNow("2027-01-10T03:05:00.000Z");
    expect(await write(cookie, {})).toBe("ok");
    expect(await show(read, true)).toBe("conflict");
    expect(await show((await all())[0], true)).toBe("ok");
    const html = await landing();
    expect(html).toContain("Kata mereka");
    expect(html).toContain(TEXT);
    expect(html).toContain("Rina &amp; Dimas");
    expect(html).not.toContain("ulasan@example.com");

    h.setNow("2027-01-10T03:06:00.000Z");
    expect(await write(cookie, { text: `${TEXT} Terima kasih.` })).toBe("ok");
    expect(await landing()).not.toContain("Kata mereka");
    expect(await show((await all())[0], true)).toBe("ok");
    expect(await outcome(h.request("/api/v1/account/review", { cookie, method: "DELETE" }))).toBe("ok");
    expect(await landing()).not.toContain("Kata mereka");
    h.setNow(NOW);
  });

  test("a customer cannot read or approve reviews", async () => {
    const cookie = await h.signUp("ulasan-lain@example.com");
    expect((await h.request("/api/v1/admin/reviews", { cookie })).status).toBe(404);
  });
});

test("the preview names a sample recipient in the language of the page", async () => {
  const cookie = await h.signUp("pratinjau@example.com");
  for (const [locale, name] of [["en", "Recipient’s name"], ["id", "Nama Penerima"]] as const) {
    const editor = await h.createPage(cookie, "birthday_card", `pratinjau-${locale}`);
    await h.db.prepare("UPDATE pages SET locale = ? WHERE slug = ?").bind(locale, `pratinjau-${locale}`).run();
    expect(await (await h.request(previewOf(editor), { cookie })).text()).toContain(name);
  }
});
