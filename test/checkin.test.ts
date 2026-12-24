import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { deskPassValid, issueDeskPass } from "../src/modules/checkin/desk-session";
import { guestPath } from "../src/domain/guest-link";
import { createHarness, outcome, type Harness } from "./harness";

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
const msg = (res: Response) => new URL(res.headers.get("Location") ?? "", "http://x").searchParams.get("msg");
const freshPin = () => String(100000 + Math.floor(Math.random() * 900000));
const cookieFrom = (res: Response) =>
  res.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

describe("F-26 desk pass", () => {
  test("a pass is bound to its page, the current PIN and its expiry", async () => {
    const secret = crypto.randomUUID();
    const pass = await issueDeskPass(secret, 7, "pin-hash-a", NOW);
    expect(await deskPassValid(secret, 7, "pin-hash-a", pass.value, NOW)).toBe(true);
    expect(await deskPassValid(secret, 8, "pin-hash-a", pass.value, NOW)).toBe(false);
    expect(await deskPassValid(secret, 7, "pin-hash-b", pass.value, NOW)).toBe(false);
    expect(await deskPassValid(secret, 7, null, pass.value, NOW)).toBe(false);
    expect(await deskPassValid(crypto.randomUUID(), 7, "pin-hash-a", pass.value, NOW)).toBe(false);
    expect(await deskPassValid(secret, 7, "pin-hash-a", pass.value, "2027-01-10T15:00:01.000Z")).toBe(false);
  });
});

async function invitation(slug: string, { isPaid = true, isOn = true } = {}) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug);
  if (!isPaid) await h.db.prepare("UPDATE pages SET granted_items = json_remove(granted_items, '$.checkin') WHERE slug = ?").bind(slug).run();
  await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi Santoso" } });
  await h.request(`${editor}/events`, {
    cookie,
    json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" },
  });
  await h.request(`${editor}/publish`, { cookie, json: {} });
  if (isOn) expect(await outcome(h.request(`${editor}/extras`, { method: "PUT", cookie, json: { extras: ["checkin"] } }))).toBe("ok");
  await h.request(`${editor}/recipients`, { cookie, json: { name: "Pak Joko" } });
  const row = await h.db
    .prepare("SELECT r.code FROM recipients r JOIN pages p ON p.id = r.page_id WHERE p.slug = ?")
    .bind(slug)
    .first<{ code: string }>();
  if (!row) throw new Error("no recipient");
  return { cookie, editor, code: row.code };
}

async function openDesk(slug: string) {
  const setup = await invitation(slug);
  const pin = freshPin();
  expect(await outcome(h.request(`${setup.editor}/checkin/pin`, { method: "PUT", cookie: setup.cookie, json: { pin } }))).toBe("ok");
  const login = await h.request(`/c/${slug}/login`, { form: { pin } });
  expect(login.status).toBe(303);
  return { ...setup, pin, desk: cookieFrom(login) };
}

describe("F-26 check-in", () => {
  test("the desk and guest QR codes need check-in switched on and paid", async () => {
    for (const [slug, options, status] of [["cekin-mati", { isOn: false }, 404], ["cekin-belum-bayar", { isPaid: false }, 200]] as const) {
      const { cookie, editor, code } = await invitation(slug, options);
      expect(await (await h.request(`${editor}/checkin`, { cookie })).json()).toMatchObject({ hasCheckin: status === 200, isPaid: false, hasPin: false });
      // The PIN can be prepared while the payment is still to come.
      expect((await h.request(`${editor}/checkin/pin`, { method: "PUT", cookie, json: { pin: freshPin() } })).status).toBe(status);
      expect((await h.request(`/c/${slug}`)).status).toBe(404);
      expect((await h.request(`/c/${slug}/${code}/qr`)).status).toBe(404);
      expect(await (await h.request(guestPath(slug, "Pak Joko", code))).text()).not.toContain("QR check-in");
    }
  });

  test("a Premium guest page shows a QR that points at the desk for that guest", async () => {
    const { code } = await invitation("cekin-qr");
    expect(await (await h.request(guestPath("cekin-qr", "Pak Joko", code))).text()).toContain(`/c/cekin-qr/${code}/qr`);
    const qr = await h.request(`/c/cekin-qr/${code}/qr`);
    expect(qr.status).toBe(200);
    expect(qr.headers.get("Content-Type")).toBe("image/svg+xml");
    expect(await qr.text()).toStartWith("<svg");
    expect((await h.request("/c/cekin-qr/ZZZZZZZZ/qr")).status).toBe(404);
  });

  test("the desk stays closed until the owner sets a PIN", async () => {
    await invitation("cekin-tutup");
    expect((await h.request("/c/cekin-tutup")).status).toBe(404);
  });

  test("a wrong PIN is refused and the guest page needs the desk PIN", async () => {
    const { code } = await openDesk("cekin-pin");
    expect(msg(await h.request("/c/cekin-pin/login", { form: { pin: "000000" } }))).toBe("checkin_pin_wrong");
    const anonymous = await h.request(`/c/cekin-pin/${code}`);
    expect(anonymous.status).toBe(303);
    expect(anonymous.headers.get("Location")).toBe("/c/cekin-pin");
    expect(await (await h.request("/c/cekin-pin")).text()).toContain('name="pin"');
  });

  test("the receptionist finds a guest, checks them in and the owner sees the count", async () => {
    const { cookie, editor, code, desk } = await openDesk("cekin-hadir");
    const search = await (await h.request("/c/cekin-hadir?q=joko", { cookie: desk })).text();
    expect(search).toContain("Pak Joko");
    expect(search).toContain(`/c/cekin-hadir/${code}`);
    expect(await (await h.request(`/c/cekin-hadir/${code}`, { cookie: desk })).text()).toContain("Tandai hadir");
    expect(msg(await h.request(`/c/cekin-hadir/${code}`, { cookie: desk, form: { pax: "3" } }))).toBe("ok_checked_in");
    const row = await h.db.prepare("SELECT checked_in_pax AS pax FROM recipients WHERE code = ?").bind(code).first<{ pax: number }>();
    expect(row?.pax).toBe(3);
    const owner = async () => (await h.request(`${editor}/checkin`, { cookie })).json();
    expect(await owner()).toMatchObject({ hasPin: true, summary: { arrived: 1, arrivedPax: 3 }, arrived: [{ name: "Pak Joko", checkedInPax: 3 }] });
    expect(msg(await h.request(`/c/cekin-hadir/${code}/undo`, { cookie: desk, form: {} }))).toBe("ok_checkin_undone");
    expect(await owner()).toMatchObject({ arrived: [] });
  });

  test("changing the PIN signs every desk out", async () => {
    const { cookie, editor, code, desk } = await openDesk("cekin-ganti");
    await h.request(`${editor}/checkin/pin`, { method: "PUT", cookie, json: { pin: freshPin() } });
    expect((await h.request(`/c/cekin-ganti/${code}`, { cookie: desk })).status).toBe(303);
    expect(msg(await h.request(`/c/cekin-ganti/${code}`, { cookie: desk, form: { pax: "1" } }))).toBeNull();
  });

  test("a desk pass from one page does not open another page's desk", async () => {
    const first = await openDesk("cekin-satu");
    const second = await openDesk("cekin-dua");
    expect((await h.request(`/c/cekin-dua/${second.code}`, { cookie: first.desk })).status).toBe(303);
  });

  test("repeated wrong PINs lock the desk sign-in", async () => {
    await openDesk("cekin-kunci");
    for (let attempt = 0; attempt < 10; attempt += 1) await h.request("/c/cekin-kunci/login", { form: { pin: "000000" }, ip: "10.9.9.9" });
    expect(msg(await h.request("/c/cekin-kunci/login", { form: { pin: "000000" }, ip: "10.9.9.9" }))).toBe("checkin_locked");
  });

  test("the PIN has six digits, and clearing it closes the desk", async () => {
    const { cookie, editor } = await openDesk("cekin-hapus");
    expect(await outcome(h.request(`${editor}/checkin/pin`, { method: "PUT", cookie, json: { pin: "12345" } }))).toBe("checkin_pin_format");
    expect(await outcome(h.request(`${editor}/checkin/pin`, { method: "DELETE", cookie }))).toBe("ok");
    expect((await h.request("/c/cekin-hapus")).status).toBe(404);
  });

  test("another user cannot set the PIN of someone else's page", async () => {
    const { editor } = await invitation("cekin-milik");
    const stranger = await h.signUp("orang-lain-cekin@example.com");
    expect((await h.request(`${editor}/checkin/pin`, { method: "PUT", cookie: stranger, json: { pin: freshPin() } })).status).toBe(404);
  });
});
