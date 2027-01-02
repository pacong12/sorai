import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { billablePhotos, billFor, chargedPhotos, isPaidFor, pageBill, paidPhotos, paidTowardsBundle, photosAllowed, themePrice, unpackBundle, usageOf } from "../src/domain/billing";
import { formatMoney } from "../src/domain/money";
import { paymentOutcome } from "../src/domain/payment-outcome";
import { qrisDrawing, qrisMerchant } from "../src/domain/qris";
import { nyecanFromEnv, signWebhook, verifyWebhook } from "../src/modules/payments/nyecan";
import { createHarness, outcome, previewOf, type Harness } from "./harness";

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
const NOW_SECONDS = String(Date.parse(NOW) / 1000);
const msg = (res: Response) => new URL(res.headers.get("Location") ?? "", "http://x").searchParams.get("msg");

describe("F-20 payment rules", () => {
  const order = { providerRef: "inv_1", totalAmount: 49_123, currency: "IDR", status: "pending" };
  const paid = { id: "inv_1", externalId: "SRI-1", status: "PAID", totalAmount: 49_123, currency: "IDR" };

  test("only invoice.paid for our invoice at the billed amount fulfils the order", () => {
    expect(paymentOutcome(true, paid, order)).toBe("fulfilled");
    expect(paymentOutcome(true, paid, { ...order, status: "expired" })).toBe("fulfilled");
    expect(paymentOutcome(false, paid, order)).toBe("ignored");
    expect(paymentOutcome(true, { ...paid, status: "PENDING" }, order)).toBe("ignored");
    expect(paymentOutcome(true, paid, { ...order, status: "paid" })).toBe("ignored");
    expect(paymentOutcome(true, { ...paid, totalAmount: 49_000 }, order)).toBe("mismatch");
    expect(paymentOutcome(true, { ...paid, currency: "USD" }, order)).toBe("mismatch");
    expect(paymentOutcome(true, { ...paid, id: "inv_other" }, order)).toBe("mismatch");
    expect(paymentOutcome(true, paid, undefined)).toBe("mismatch");
  });

  test("prices are shown in the currency they are charged in", () => {
    expect(formatMoney(49_000, "IDR", "id").replace(/\s/g, "")).toBe("Rp49.000");
    expect(formatMoney(1_200, "USD", "en")).toBe("$12");
    expect(formatMoney(1_250, "USD", "en")).toBe("$12.50");
  });

  test("a webhook signature covers the exact body and a fresh timestamp", async () => {
    const secret = crypto.randomUUID();
    const signature = await signWebhook(secret, NOW_SECONDS, "{}");
    expect(await verifyWebhook(secret, { timestamp: NOW_SECONDS, signature }, "{}", NOW)).toBe(true);
    expect(await verifyWebhook(secret, { timestamp: NOW_SECONDS, signature }, "{ }", NOW)).toBe(false);
    expect(await verifyWebhook(crypto.randomUUID(), { timestamp: NOW_SECONDS, signature }, "{}", NOW)).toBe(false);
    const stale = String(Number(NOW_SECONDS) - 301);
    expect(await verifyWebhook(secret, { timestamp: stale, signature: await signWebhook(secret, stale, "{}") }, "{}", NOW)).toBe(false);
    expect(await verifyWebhook(undefined, { timestamp: NOW_SECONDS, signature }, "{}", NOW)).toBe(false);
  });
});

function invoiceFor(externalId: string, amount: number) {
  return { id: `inv_${externalId}`, external_id: externalId, status: "PENDING", base_amount: amount, unique_code: 123, total_amount: amount + 123, qris_string: "000201", checkout_url: `https://pay.example.test/c/${externalId}`, expires_at: "2027-01-10T04:00:00.000Z" };
}

function mockInvoices() {
  h.respondToPayments(({ init }) => {
    const body = JSON.parse(String(init?.body)) as { external_id: string; amount: number };
    return Response.json(invoiceFor(body.external_id, body.amount), { status: 201 });
  });
}

/** A wedding ready to go out: Rp25.000 for the page, Rp10.000 for the premium theme. */
const READY_TOTAL = 35_000;
async function readyWedding(slug: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug, { isPaid: false });
  await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi Santoso" } });
  await h.request(`${editor}/events`, { cookie, json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" } });
  const sakura = await h.db.prepare("SELECT id FROM templates WHERE code = 'invitation-sakura'").first<{ id: number }>();
  expect(await outcome(h.request(`${editor}/template`, { method: "PUT", cookie, json: { templateId: sakura?.id } }))).toBe("ok");
  return { cookie, editor };
}

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46]);
async function addPhoto(cookie: string, editor: string, kind: "cover" | "gallery") {
  const body = new FormData();
  body.set("kind", kind);
  body.set("file", new File([JPEG], "foto.jpg", { type: "image/jpeg" }));
  expect(await outcome(h.request(`${editor}/media`, { cookie, multipart: body }))).toBe("ok");
}

type BillView = { lines: { code: string; quantity: number; unitAmount: number }[]; totalAmount: number; orders: { publicId: string; status: string; receipt: string | null }[]; paymentsEnabled: boolean };
const billOf = async (cookie: string, editor: string) => (await h.request(`${editor}/bill`, { cookie })).json<BillView>();
const checkout = (cookie: string, editor: string, totalAmount: number) => h.request(`${editor}/checkout`, { cookie, json: { totalAmount, currency: "IDR" } });

async function deliver(event: object, eventId: string, timestamp = NOW_SECONDS) {
  const raw = JSON.stringify(event);
  const signature = await signWebhook(h.env.NYECAN_WEBHOOK_SECRET ?? "", timestamp, raw);
  return h.request("/api/payments/webhook/nyecan", {
    raw,
    origin: null,
    headers: { "Content-Type": "application/json", "X-Timestamp": timestamp, "X-Signature": signature, "X-Event-Id": eventId },
  });
}

async function latestOrder(slug: string) {
  return h.db
    .prepare("SELECT o.public_id AS publicId, o.total_amount AS total, o.status FROM orders o JOIN pages p ON p.id = o.page_id WHERE p.slug = ? ORDER BY o.id DESC")
    .bind(slug)
    .first<{ publicId: string; total: number; status: string }>();
}

const statusOf = async (slug: string) => (await h.db.prepare("SELECT status FROM pages WHERE slug = ?").bind(slug).first<{ status: string }>())?.status;

describe("T-033 billing rules", () => {
  const prices = { invitation: 35_000, card: 15_000, photo: 1_000, music: 10_000, theme: 10_000, theme3d: 15_000, recipients: 15_000, checkin: 30_000, album: 30_000, domain: 50_000, video: 10_000, bundle: 69_000, unbranded: 15_000, currency: "IDR" } as const;
  const wedding = { kind: "invitation", photos: 22, hasMusic: true, hasVideo: false, hasDomain: false, tier: "free", theme: "roses", recipients: 20, extras: ["checkin"] } as const;

  test("a bill lists what is used, once, and only what is not paid yet", () => {
    const usage = usageOf(wedding);
    expect(billFor(usage, {}, prices)).toEqual({
      lines: [
        { code: "invitation", quantity: 1, unitAmount: 35_000 },
        { code: "photo", quantity: 7, unitAmount: 1_000 },
        { code: "music", quantity: 1, unitAmount: 10_000 },
        { code: "checkin", quantity: 1, unitAmount: 30_000 },
      ],
      totalAmount: 82_000,
      currency: "IDR",
    });
    expect(billFor(usage, usage, prices).totalAmount).toBe(0);
    expect(billFor(usageOf({ ...wedding, photos: 25 }), usage, prices)).toEqual({ lines: [{ code: "photo", quantity: 3, unitAmount: 1_000 }], totalAmount: 3_000, currency: "IDR" });
    // Taking things away never turns into a negative bill.
    expect(billFor(usageOf({ ...wedding, photos: 0, hasMusic: false, extras: [] }), usage, prices).totalAmount).toBe(0);
    expect(billFor(usage, {}, { ...prices, checkin: 0 }).totalAmount).toBe(52_000);
  });

  test("a card costs less, has no check-in, and the larger list counts from recipient 301", () => {
    const card = { ...wedding, kind: "card", photos: 0, hasMusic: false, recipients: 300 } as const;
    expect(billFor(usageOf(card), {}, prices).lines).toEqual([{ code: "card", quantity: 1, unitAmount: 15_000 }]);
    expect(billFor(usageOf({ ...card, recipients: 301 }), {}, prices).totalAmount).toBe(30_000);
    expect(billFor(usageOf({ ...card, recipients: 1, extras: ["recipients"] }), {}, prices).totalAmount).toBe(30_000);
  });

  test("a switched-off gallery costs nothing, and unpaid photos stay hidden behind the cover", () => {
    const photos = [{ id: 1, kind: "gallery" }, { id: 2, kind: "cover" }, { id: 3, kind: "gallery" }] as const;
    expect(billablePhotos(photos, ["gallery"]).map(({ id }) => id)).toEqual([2]);
    expect(paidPhotos(photos, [], 2).map(({ id }) => id)).toEqual([2, 1]);
    expect(paidPhotos(photos, [], 0)).toEqual([]);
    expect(paidPhotos(photos, [], Infinity).length).toBe(3);
    // T-109, T-133: fifteen come with every page, on top of what was paid.
    expect([photosAllowed({}, prices), photosAllowed({ photo: 2 }, prices), photosAllowed({}, { ...prices, photo: 0 })]).toEqual([15, 17, Infinity]);
    expect([0, 15, 16].map(chargedPhotos)).toEqual([0, 0, 1]);
  });

  test("T-133 the package holds everything but a domain, and what was paid before comes off its price", () => {
    const full = usageOf({ ...wedding, photos: 200, hasVideo: true, tier: "premium", recipients: 900, extras: ["checkin", "album"] });
    const packed = (over: Partial<Parameters<typeof pageBill>[0]> = {}) => pageBill({ usage: full, covered: {}, prices, paidBefore: 0, wantsBundle: false, ...over });
    // Nobody pays more for the parts than for the whole, chosen or not.
    expect(packed()).toEqual({ lines: [{ code: "bundle", quantity: 1, unitAmount: 69_000 }], totalAmount: 69_000, currency: "IDR" });
    expect(packed({ usage: { ...full, domain: 1 } }).totalAmount).toBe(119_000);
    const small = usageOf({ ...wedding, photos: 3, hasMusic: false, extras: [] });
    expect(packed({ usage: small }).totalAmount).toBe(35_000);
    expect(packed({ usage: small, wantsBundle: true }).totalAmount).toBe(69_000);
    // Rp35.000 paid for the page: the rest of the package is Rp34.000, and a discount comes off the package only.
    expect(packed({ covered: { invitation: 1 }, paidBefore: 35_000, wantsBundle: true })).toMatchObject({ lines: [{ code: "bundle" }, { code: "credit", unitAmount: -35_000 }], totalAmount: 34_000 });
    expect(packed({ covered: { invitation: 1 }, paidBefore: 35_000, percentOff: 10 }).totalAmount).toBe(69_000 - 6_900 - 35_000);
    // Never free by itself: a bill of nothing would leave the package unpaid.
    expect(packed({ covered: { invitation: 1 }, paidBefore: 90_000 }).totalAmount).toBe(1_000);
    const has = unpackBundle({ bundle: 1 });
    expect(packed({ covered: has, wantsBundle: true }).totalAmount).toBe(0);
    expect((["photo", "theme", "recipients", "checkin", "album", "video", "domain"] as const).filter((code) => !isPaidFor(code, has, prices))).toEqual(["domain"]);
    // Without a price it is not for sale.
    expect(packed({ prices: { ...prices, bundle: 0 }, wantsBundle: true }).lines.some(({ code }) => code === "bundle")).toBe(false);
    expect(pageBill({ usage: { card: 1 }, covered: {}, prices, paidBefore: 0, wantsBundle: true }).lines.map(({ code }) => code)).toEqual(["card"]);
  });

  test("T-141 a theme in 3D costs something on top of a premium theme, and who paid for a premium one pays the difference", () => {
    const small = { ...wedding, photos: 0, hasMusic: false, extras: [], tier: "premium" } as const;
    const flat = usageOf(small);
    for (const theme of ["gebyok", "minang", "bali"] as const) {
      const deep = usageOf({ ...small, theme });
      expect(billFor(deep, {}, prices).lines.slice(1)).toEqual([{ code: "theme", quantity: 1, unitAmount: 10_000 }, { code: "theme3d", quantity: 1, unitAmount: 15_000 }]);
      expect(billFor(deep, flat, prices).totalAmount).toBe(15_000);
      expect(themePrice({ tier: "premium", theme }, prices)).toBe(25_000);
    }
    expect(themePrice({ tier: "premium", theme: "roses" }, prices)).toBe(10_000);
    expect(themePrice({ tier: "free", theme: "roses" }, prices)).toBe(0);
    expect(isPaidFor("theme3d", unpackBundle({ bundle: 1 }), prices)).toBe(true);
  });

  test("T-133 a domain does not count towards the package", () => {
    const line = (code: "invitation" | "domain", unitAmount: number) => ({ code, quantity: 1, unitAmount });
    expect(paidTowardsBundle({ amount: 85_000, items: [line("invitation", 35_000), line("domain", 50_000)] })).toBe(35_000);
    expect(paidTowardsBundle({ amount: 42_500, items: [line("invitation", 35_000), line("domain", 50_000), { code: "discount", quantity: 1, unitAmount: -42_500 }] })).toBe(17_500);
    expect(paidTowardsBundle({ amount: 49_000, items: [] })).toBe(49_000);
  });
});

describe("F-20 checkout", () => {
  test("a page is free to fill in, shows its bill, and cannot go out unpaid", async () => {
    const { cookie, editor } = await readyWedding("tagihan-nikah");
    const bill = await billOf(cookie, editor);
    expect(bill.lines.map(({ code }) => code)).toEqual(["invitation", "theme"]);
    expect(bill).toMatchObject({ totalAmount: READY_TOTAL, orders: [], paymentsEnabled: true });
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("needs_payment");
    expect(await statusOf("tagihan-nikah")).toBe("draft");
    expect(await (await h.request(previewOf(editor), { cookie })).text()).toContain("Dibuat dengan Wrenletters");
  });

  test("checkout bills the page, stores the lines and sends the owner to Nyecan, once per bill", async () => {
    mockInvoices();
    const { cookie, editor } = await readyWedding("bayar-nikah");
    const res = await checkout(cookie, editor, READY_TOTAL);
    expect(res.status).toBe(201);
    const order = await latestOrder("bayar-nikah");
    const answer = { checkoutUrl: `https://pay.example.test/c/${order?.publicId}`, hasQris: true };
    expect(await res.json()).toEqual(answer);
    expect(order).toMatchObject({ total: READY_TOTAL + 123, status: "pending" });
    const sent = JSON.parse(String(h.paymentCalls.at(-1)?.init?.body)) as Record<string, unknown>;
    expect(sent).toMatchObject({ amount: READY_TOTAL, external_id: order?.publicId, app: "wrenletters", description: "Wrenletters Undangan" });
    for (const secret of ["bayar-nikah", "Budi"]) expect(JSON.stringify(sent)).not.toContain(secret);
    expect(String(sent.return_url)).toEndWith(`${editor.replace("/api/v1/", "/app/")}/checkout`);

    const calls = h.paymentCalls.length;
    expect(await (await checkout(cookie, editor, READY_TOTAL)).json()).toEqual(answer);
    expect(h.paymentCalls.length).toBe(calls);
  });

  test("the owner never pays another total than the one on screen, nor for a page that is not ready", async () => {
    mockInvoices();
    const { cookie, editor } = await readyWedding("total-berubah");
    for (let added = 0; added < 15; added += 1) await addPhoto(cookie, editor, "gallery");
    expect((await billOf(cookie, editor)).totalAmount).toBe(READY_TOTAL);
    await addPhoto(cookie, editor, "cover");
    expect(await outcome(checkout(cookie, editor, READY_TOTAL))).toBe("bill_changed");
    const empty = await h.createPage(cookie, "wedding", "belum-lengkap", { isPaid: false });
    expect(await outcome(checkout(cookie, empty, 25_000))).toBe("needs_person");
    expect(await latestOrder("total-berubah")).toBeNull();
  });

  test("another user cannot see or pay someone else's bill", async () => {
    mockInvoices();
    const { editor } = await readyWedding("bukan-milikmu");
    const stranger = await h.signUp("orang-lain-bayar@example.com");
    expect((await checkout(stranger, editor, READY_TOTAL)).status).toBe(404);
    expect((await h.request(`${editor}/bill`, { cookie: stranger })).status).toBe(404);
    expect((await h.request(`${editor}/extras`, { method: "PUT", cookie: stranger, json: { extras: [] } })).status).toBe(404);
  });

  test("a full QRIS pool and a gateway error are reported without creating an order", async () => {
    const { cookie, editor } = await readyWedding("qris-penuh");
    h.respondToPayments(() => Response.json({ error: { code: "POOL_EXHAUSTED" } }, { status: 422 }));
    expect(await outcome(checkout(cookie, editor, READY_TOTAL))).toBe("payment_pool_full");
    h.respondToPayments(() => new Response("down", { status: 502 }));
    expect(await outcome(checkout(cookie, editor, READY_TOTAL))).toBe("payment_failed");
    expect(await latestOrder("qris-penuh")).toBeNull();
  });

  test("a card has no check-in to switch on", async () => {
    const cookie = await h.signUp("kartu-tambahan@example.com");
    const card = await h.createPage(cookie, "christmas", "kartu-tambahan", { isPaid: false });
    const put = (extras: string[]) => outcome(h.request(`${card}/extras`, { method: "PUT", cookie, json: { extras } }));
    expect(await put(["checkin"])).toBe("invalid_input");
    expect(await put(["watermark"])).toBe("invalid_input");
    expect(await put(["bundle"])).toBe("invalid_input");
    expect(await put(["recipients"])).toBe("ok");
    expect(await billOf(cookie, card)).toMatchObject({ totalAmount: 15_000 });
  });
});

describe("F-20 / F-21 webhook", () => {
  async function pendingOrder(slug: string) {
    mockInvoices();
    const { cookie, editor } = await readyWedding(slug);
    return { cookie, editor, ...(await openOrder(cookie, editor, slug, READY_TOTAL)) };
  }

  async function openOrder(cookie: string, editor: string, slug: string, totalAmount: number) {
    expect((await checkout(cookie, editor, totalAmount)).status).toBe(201);
    const order = await latestOrder(slug);
    if (!order) throw new Error("no order");
    return { order, paid: { event: "invoice.paid", data: { ...invoiceFor(order.publicId, totalAmount), status: "PAID" } } };
  }

  test("a signed invoice.paid publishes the page and gives a numbered receipt", async () => {
    const { cookie, editor, order, paid } = await pendingOrder("lunas-nikah");
    expect((await h.request(`${editor}/receipts/${order.publicId}`, { cookie })).status).toBe(404);
    const res = await deliver(paid, "evt-lunas-1");
    expect(await res.json()).toEqual({ result: "fulfilled" });
    expect(await statusOf("lunas-nikah")).toBe("published");
    const html = await (await h.request("/u/lunas-nikah")).text();
    expect(html).toContain('data-theme="japan"');
    expect(html).not.toContain("Dibuat dengan Wrenletters");

    const bill = await billOf(cookie, editor);
    expect(bill).toMatchObject({ lines: [], totalAmount: 0, orders: [{ status: "paid" }] });
    const receipt = await (await h.request(`${editor}/receipts/${order.publicId}`, { cookie })).json();
    expect(receipt).toMatchObject({
      number: bill.orders[0]?.receipt,
      buyerEmail: "lunas-nikah@example.com",
      pageSlug: "lunas-nikah",
      planName: null,
      amount: READY_TOTAL,
      currency: "IDR",
      totalAmount: READY_TOTAL + 123,
      items: [{ code: "invitation", quantity: 1, unitAmount: 25_000 }, { code: "theme", quantity: 1, unitAmount: 10_000 }],
    });
    const stranger = await h.signUp("nota-asing@example.com");
    expect((await h.request(`${editor}/receipts/${order.publicId}`, { cookie: stranger })).status).toBe(404);
  });

  test("T-088 the buyer keeps the receipt after the page is gone, and only a super admin gets the export", async () => {
    const { cookie, order, paid } = await pendingOrder("nota-tetap");
    const mine = `/api/v1/payments/${order.publicId}/receipt`;
    expect((await h.request(mine, { cookie })).status).toBe(404);
    await deliver(paid, "evt-nota-tetap");
    await h.db.prepare("DELETE FROM pages WHERE slug = 'nota-tetap'").run();
    expect(await (await h.request(mine, { cookie })).json()).toMatchObject({ pageTitle: null, occasion: null, totalAmount: READY_TOTAL + 123, seller: { name: "PT Griya Srawung Murakabi", email: "hello@wrenletters.online" } });
    const other = await h.signUp("rekap@example.com");
    expect((await h.request(mine, { cookie: other })).status).toBe(404);

    const setRole = (role: string) => h.db.prepare("UPDATE user SET platform_role = ? WHERE email = 'rekap@example.com'").bind(role).run();
    const download = () => h.request("/api/v1/admin/payments.csv", { cookie: other });
    expect((await download()).status).toBe(404);
    await setRole("support_admin");
    expect((await download()).status).not.toBe(200);
    await setRole("super_admin");
    const lines = (await (await download()).text()).split("\r\n");
    expect(lines[0]).toContain("Nomor urut,Nomor nota,Nomor pesanan");
    const row = lines.find((line) => line.includes(order.publicId));
    expect(row).toMatch(/^\d+,INV-[0-9A-F]{16},WRL-/);
    expect(row).toContain(`,nota-tetap@example.com,,Undangan; Tema premium,${READY_TOTAL},123,${READY_TOTAL + 123},IDR,Nyecan (QRIS),`);
    expect(await h.db.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'order.export'").first<{ n: number }>()).toEqual({ n: 1 });
  });

  test("what is added after publishing is billed on its own, and guests see it once it is paid", async () => {
    const { cookie, editor, paid } = await pendingOrder("tambah-foto");
    await deliver(paid, "evt-tambah-1");
    for (let added = 0; added < 17; added += 1) await addPhoto(cookie, editor, "gallery");
    const guests = async () => (await (await h.request("/u/tambah-foto")).text()).match(/src="\/media\//g)?.length ?? 0;
    expect(await guests()).toBe(15);
    expect(await billOf(cookie, editor)).toMatchObject({ lines: [{ code: "photo", quantity: 2, unitAmount: 1_000 }], totalAmount: 2_000 });
    const more = await openOrder(cookie, editor, "tambah-foto", 2_000);
    await deliver(more.paid, "evt-tambah-2");
    expect(await guests()).toBe(17);
    const { totalAmount, orders } = await billOf(cookie, editor);
    expect(totalAmount).toBe(0);
    expect(orders.map(({ receipt }) => receipt)).toEqual(orders.map(({ publicId }) => publicId.replace("WRL-", "INV-")));
    const { results } = await h.db.prepare("SELECT invoice_number AS n FROM orders WHERE page_id = (SELECT id FROM pages WHERE slug = 'tambah-foto') ORDER BY id").all<{ n: number }>();
    expect(results[1]?.n).toBe((results[0]?.n ?? 0) + 1);

    // Prices may change; what is paid stays paid.
    await h.db.prepare("UPDATE prices SET amount_idr = 5000 WHERE code = 'photo'").run();
    expect((await billOf(cookie, editor)).totalAmount).toBe(0);
    await h.db.prepare("UPDATE prices SET amount_idr = 1000 WHERE code = 'photo'").run();
  });

  test("T-133 the package after publishing costs what is left of it, and then everything is open", async () => {
    const { cookie, editor, paid } = await pendingOrder("paket-susulan");
    await deliver(paid, "evt-paket-1");
    const put = (extras: string[]) => outcome(h.request(`${editor}/extras`, { method: "PUT", cookie, json: { extras } }));
    expect(await put(["unbranded"])).toBe("invalid_input");
    expect(await put(["bundle", "checkin", "album"])).toBe("ok");
    expect(await billOf(cookie, editor)).toMatchObject({ lines: [{ code: "bundle", unitAmount: 69_000 }, { code: "credit", unitAmount: -READY_TOTAL }], totalAmount: 69_000 - READY_TOTAL });
    const data = async () => (await h.request(editor, { cookie })).json<{ bundle: string | null; prices: Record<string, number> }>();
    expect(await data()).toMatchObject({ bundle: "chosen", prices: { photo: 0, checkin: 0, domain: 50_000 } });
    const album = async () => (await (await h.request(`${editor}/album`, { cookie })).json<{ isPaid: boolean }>()).isPaid;
    expect(await album()).toBe(false);
    const rest = await openOrder(cookie, editor, "paket-susulan", 69_000 - READY_TOTAL);
    await deliver(rest.paid, "evt-paket-2");
    expect(await album()).toBe(true);
    for (let added = 0; added < 17; added += 1) await addPhoto(cookie, editor, "gallery");
    expect((await billOf(cookie, editor)).totalAmount).toBe(0);
    expect((await (await h.request("/u/paket-susulan")).text()).match(/src="\/media\//g)?.length).toBe(17);
    expect(await data()).toMatchObject({ bundle: "paid" });
  });

  test("T-133 who paid the price of the package in parts has the package", async () => {
    const { cookie, editor, paid } = await pendingOrder("paket-dicicil");
    await h.db.prepare("UPDATE orders SET amount = 70000 WHERE public_id = ?").bind(paid.data.external_id).run();
    await deliver(paid, "evt-cicil");
    expect(await (await h.request(editor, { cookie })).json()).toMatchObject({ bundle: "paid", bill: { totalAmount: 0 } });
  });

  test("T-133 a card goes out for free with a small line that leads to us, until that is bought off", async () => {
    mockInvoices();
    const cookie = await h.signUp("kartu-gratis@example.com");
    const editor = await h.createPage(cookie, "christmas", "kartu-gratis", { isPaid: false });
    await h.db.prepare("UPDATE pages SET title = 'Selamat Natal', message = 'Damai', sender_name = 'Budi' WHERE slug = 'kartu-gratis'").run();
    expect((await billOf(cookie, editor)).totalAmount).toBe(0);
    const publish = await h.request(`${editor}/publish`, { cookie, json: {} });
    expect(await outcome(Promise.resolve(publish))).toBe("ok");
    const guest = async () => (await h.request("/u/kartu-gratis")).text();
    expect(await guest()).toMatch(/<a href="[^"]*\?utm_source=card"[^>]*>Dibuat dengan Wrenletters/);
    expect(await outcome(h.request(`${editor}/extras`, { method: "PUT", cookie, json: { extras: ["unbranded"] } }))).toBe("ok");
    expect(await guest()).toContain("Dibuat dengan Wrenletters");
    const order = await openOrder(cookie, editor, "kartu-gratis", 15_000);
    await deliver(order.paid, "evt-kartu-gratis");
    expect(await guest()).not.toContain("Dibuat dengan Wrenletters");
  });

  test("T-133 an order for a card from before stays without the line", async () => {
    const cookie = await h.signUp("kartu-lama@example.com");
    const editor = await h.createPage(cookie, "christmas", "kartu-lama", { isPaid: false });
    await h.db.prepare("UPDATE pages SET message = 'Damai', sender_name = 'Budi', extras = '[\"unbranded\"]' WHERE slug = 'kartu-lama'").run();
    mockInvoices();
    const { order, paid } = await openOrder(cookie, editor, "kartu-lama", 15_000);
    await h.db.prepare("UPDATE orders SET items = ? WHERE public_id = ?").bind(JSON.stringify([{ code: "card", quantity: 1, unitAmount: 15_000 }]), order.publicId).run();
    await deliver(paid, "evt-kartu-lama");
    expect(await (await h.request("/u/kartu-lama")).text()).not.toContain("Dibuat dengan Wrenletters");
  });

  test("something added while the payment is under way keeps the page a draft until it is paid too", async () => {
    const { cookie, editor, paid } = await pendingOrder("sambil-bayar");
    for (let added = 0; added < 16; added += 1) await addPhoto(cookie, editor, "gallery");
    await deliver(paid, "evt-sambil");
    expect(await statusOf("sambil-bayar")).toBe("draft");
    expect(await billOf(cookie, editor)).toMatchObject({ totalAmount: 1_000 });
  });

  test("T-141 a published page needs its theme in 3D paid first, and the package has it", async () => {
    const { cookie, editor, paid } = await pendingOrder("tema-3d");
    await deliver(paid, "evt-3d-1");
    const bali = await h.db.prepare("SELECT id FROM templates WHERE code = 'invitation-bali'").first<{ id: number }>();
    const pick = () => outcome(h.request(`${editor}/template`, { method: "PUT", cookie, json: { templateId: bali?.id } }));
    expect(await pick()).toBe("template_unpaid");
    expect(await outcome(h.request(`${editor}/extras`, { method: "PUT", cookie, json: { extras: ["bundle"] } }))).toBe("ok");
    const rest = await openOrder(cookie, editor, "tema-3d", 69_000 - READY_TOTAL);
    await deliver(rest.paid, "evt-3d-2");
    expect(await pick()).toBe("ok");
    expect((await billOf(cookie, editor)).totalAmount).toBe(0);
  });

  test("what was free when the page went out stays free for it", async () => {
    await h.db.prepare("UPDATE prices SET amount_idr = 0").run();
    const { cookie, editor } = await readyWedding("masa-gratis");
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
    await h.db.batch([
      h.db.prepare("UPDATE prices SET amount_idr = CASE code WHEN 'invitation' THEN 25000 WHEN 'card' THEN 0 WHEN 'bundle' THEN 69000 WHEN 'unbranded' THEN 15000 WHEN 'photo' THEN 1000 WHEN 'recipients' THEN 15000 WHEN 'checkin' THEN 30000 ELSE 10000 END"),
    ]);
    expect((await billOf(cookie, editor)).totalAmount).toBe(0);
  });

  test("a copy of a paid page is not paid", async () => {
    const { cookie, editor, paid } = await pendingOrder("salin-lunas");
    await deliver(paid, "evt-salin");
    const { id } = await (await h.request(`${editor}/duplicate`, { cookie, json: { slug: "salin-lunas-2" } })).json<{ id: number }>();
    expect(await billOf(cookie, `/api/v1/pages/${id}`)).toMatchObject({ totalAmount: READY_TOTAL, orders: [] });
  });

  test("a redelivered event is acknowledged once and not applied twice", async () => {
    const { paid } = await pendingOrder("dobel-kirim");
    expect(await (await deliver(paid, "evt-dobel")).json()).toEqual({ result: "fulfilled" });
    expect(await (await deliver(paid, "evt-dobel")).json()).toEqual({ result: "duplicate" });
    expect(await (await deliver(paid, "evt-dobel-lain")).json()).toEqual({ result: "ignored" });
    const events = await h.db.prepare("SELECT COUNT(*) AS n FROM payment_events WHERE provider_event_id = 'evt-dobel'").first<{ n: number }>();
    expect(events?.n).toBe(1);
  });

  test("a wrong amount or foreign invoice id never pays for the page", async () => {
    const { paid } = await pendingOrder("nominal-salah");
    const short = { ...paid, data: { ...paid.data, total_amount: 1_000 } };
    expect(await (await deliver(short, "evt-kurang")).json()).toEqual({ result: "mismatch" });
    const foreign = { ...paid, data: { ...paid.data, id: "inv_lain" } };
    expect(await (await deliver(foreign, "evt-asing")).json()).toEqual({ result: "mismatch" });
    expect((await latestOrder("nominal-salah"))?.status).toBe("pending");
    expect(await statusOf("nominal-salah")).toBe("draft");
  });

  test("a bad signature or a replayed old timestamp is rejected with 401", async () => {
    const { paid } = await pendingOrder("tanda-tangan");
    const raw = JSON.stringify(paid);
    const forged = await h.request("/api/payments/webhook/nyecan", {
      raw,
      origin: null,
      headers: { "Content-Type": "application/json", "X-Timestamp": NOW_SECONDS, "X-Signature": "0".repeat(64), "X-Event-Id": "evt-palsu" },
    });
    expect(forged.status).toBe(401);
    expect((await deliver(paid, "evt-lama", String(Number(NOW_SECONDS) - 3600))).status).toBe(401);
    expect(await statusOf("tanda-tangan")).toBe("draft");
  });

  test("other events such as ping are logged and ignored", async () => {
    const res = await deliver({ event: "ping", data: {} }, "evt-ping");
    expect(await res.json()).toEqual({ result: "ignored" });
  });
});

test("T-086 an invoice reports to our own address, but never to one Nyecan cannot reach", async () => {
  const sent: Record<string, unknown>[] = [];
  const nyecan = nyecanFromEnv({ NYECAN_API_KEY: crypto.randomUUID(), NYECAN_WEBHOOK_SECRET: crypto.randomUUID() }, async (_url, init) => {
    sent.push(JSON.parse(String(init?.body)));
    return Response.json(invoiceFor("A", 5_000), { status: 201 });
  });
  const invoice = { externalId: "A", amount: 5_000, expiresInMinutes: 30, returnUrl: "https://example.test/", description: "x" };
  for (const origin of ["https://example.test", "http://localhost:8787"]) await nyecan?.createInvoice({ ...invoice, callbackUrl: `${origin}/api/payments/webhook/nyecan` });
  expect(sent.map((body) => body.callback_url)).toEqual(["https://example.test/api/payments/webhook/nyecan", undefined]);
});

describe("T-087 paying on our own screen", () => {
  const CODE = "00020101021226150011ID.TEST.WWW5303360540545123" + "5802ID5907TOKO AB6007CILACAP6304ABCD";
  const ordersOf = async (cookie: string, editor: string) => ((await (await h.request(`${editor}/bill`, { cookie })).json()) as { orders: { amount: number; totalAmount: number; status: string; qris: string | null; secondsLeft: number }[] }).orders;

  test("the owner gets the code, both amounts and the time left, and no code once it is too late", async () => {
    h.respondToPayments(({ init }) => {
      const body = JSON.parse(String(init?.body)) as { external_id: string; amount: number };
      return Response.json({ ...invoiceFor(body.external_id, body.amount), qris_string: CODE }, { status: 201 });
    });
    const { cookie, editor } = await readyWedding("qris-sendiri");
    expect((await checkout(cookie, editor, READY_TOTAL)).status).toBe(201);
    const [order] = await ordersOf(cookie, editor);
    expect(order).toMatchObject({ amount: READY_TOTAL, totalAmount: READY_TOTAL + 123, status: "pending", qris: CODE });
    expect(order?.secondsLeft).toBeGreaterThan(0);
    await h.db.prepare("UPDATE orders SET expires_at = '2020-01-01T00:00:00.000Z' WHERE qris = ?").bind(CODE).run();
    expect((await ordersOf(cookie, editor))[0]).toMatchObject({ status: "expired", qris: null, secondsLeft: 0 });
  });

  test("reads the name a bank app shows, and survives a broken code", () => {
    expect(qrisMerchant(CODE)).toBe("TOKO AB");
    for (const broken of ["", "5", "59xx", "000201", "5900"]) expect(qrisMerchant(broken)).toBeNull();
  });

  test("draws a black code with an empty edge", () => {
    const { size, path } = qrisDrawing(CODE);
    expect(path).toStartWith("M4 4h1");
    expect(size).toBeGreaterThan(21 + 8);
  });
});

describe("T-102 marketing account", () => {
  const setRole = (slug: string, role: string) => h.db.prepare("UPDATE user SET platform_role = ? WHERE email = ?").bind(role, `${slug}@example.com`).run();

  test("its pages go out complete without a payment or an order, also after later additions", async () => {
    const { cookie, editor } = await readyWedding("contoh-marketing");
    await setRole("contoh-marketing", "marketing");
    expect(await billOf(cookie, editor)).toMatchObject({ lines: [], totalAmount: 0, orders: [] });
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
    expect(await statusOf("contoh-marketing")).toBe("published");
    await addPhoto(cookie, editor, "cover");
    expect((await billOf(cookie, editor)).totalAmount).toBe(0);
    expect(await (await h.request("/u/contoh-marketing")).text()).toContain("/media/");
    expect(await latestOrder("contoh-marketing")).toBeNull();
    // Taking the role away puts the page back under the rules every customer has.
    await setRole("contoh-marketing", "customer");
    expect((await billOf(cookie, editor)).totalAmount).toBeGreaterThan(0);
  });

  test("it is no staff account, and helping on a customer's page does not make that page free", async () => {
    const { cookie, editor } = await readyWedding("bukan-staf");
    const helper = await h.signUp("pembantu@example.com");
    await setRole("pembantu", "marketing");
    expect((await h.request("/api/v1/admin/overview", { cookie: helper })).status).toBe(404);
    expect((await h.request(`${editor}/bill`, { cookie: helper })).status).toBe(404);
    await h.db.prepare("INSERT INTO page_members (page_id, user_id, role, created_at) SELECT p.id, u.id, 'collaborator', p.created_at FROM pages p, user u WHERE p.slug = 'bukan-staf' AND u.email = 'pembantu@example.com'").run();
    expect((await billOf(cookie, editor)).totalAmount).toBe(READY_TOTAL);
  });
});
