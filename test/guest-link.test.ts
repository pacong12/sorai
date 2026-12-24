import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { guestCode, guestNamePart, guestPath } from "../src/domain/guest-link";
import { generateRecipientCode } from "../src/domain/recipient-code";
import { createHarness, type Harness } from "./harness";

describe("T-010 guest link domain", () => {
  test("names become readable lowercase words without accents or punctuation", () => {
    expect(guestNamePart("Pak Joko")).toBe("pak-joko");
    expect(guestNamePart("H. Ahmad, S.Pd.")).toBe("h-ahmad-s-pd");
    expect(guestNamePart("Andrés Müller")).toBe("andres-muller");
    expect(guestNamePart("王小明")).toBe("");
    expect(guestNamePart("Keluarga Besar Bapak Sutrisno Wiryodiningrat dan Ibu").length).toBeLessThanOrEqual(40);
  });

  test("a path carries the name part and the lowercase code", () => {
    expect(guestPath("budi-ani", "Pak Joko", "K7P2Q9XA")).toBe("/u/budi-ani/pak-joko-k7p2q9xa");
    expect(guestPath("budi-ani", "王小明", "K7P2Q9XA")).toBe("/u/budi-ani/k7p2q9xa");
  });

  test("only the trailing code identifies the guest", () => {
    expect(guestCode("pak-joko-k7p2q9xa")).toBe("K7P2Q9XA");
    expect(guestCode("orang-lain-k7p2q9xa")).toBe("K7P2Q9XA");
    expect(guestCode("K7P2Q9XA")).toBe("K7P2Q9XA");
    expect(guestCode("pak-joko")).toBeNull();
    expect(guestCode("pak-joko-k7p2q9x0")).toBeNull();
    expect(guestCode("rsvp")).toBeNull();
  });

  test("every generated code survives the round trip for awkward names", () => {
    const names = ["", "-", "Pak Joko", "H. Ahmad, S.Pd.", "王小明", "abcdefgh", "Tamu-12345678", "x".repeat(200), "Ñoño 🎉", "../../admin"];
    for (const name of names) {
      for (let i = 0; i < 50; i++) {
        const code = generateRecipientCode();
        const segment = guestPath("slug", name, code).split("/").at(-1) ?? "";
        expect(guestCode(segment)).toBe(code);
      }
    }
  });
});

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

async function guestOn(slug: string, name: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug);
  await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi Santoso" } });
  await h.request(`${editor}/events`, {
    cookie,
    json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" },
  });
  await h.request(`${editor}/publish`, { cookie, json: {} });
  await h.request(`${editor}/recipients`, { cookie, json: { name } });
  const row = await h.db
    .prepare("SELECT r.code FROM recipients r JOIN pages p ON p.id = r.page_id WHERE p.slug = ?")
    .bind(slug)
    .first<{ code: string }>();
  if (!row) throw new Error("no recipient");
  return { cookie, editor, code: row.code, path: guestPath(slug, name, row.code) };
}

describe("T-010 guest link routes", () => {
  test("the recipients screen and the guest page use the name + code address", async () => {
    const { cookie, editor, path } = await guestOn("tautan-nama", "Pak Joko");
    expect(await (await h.request(`${editor}/recipients`, { cookie })).text()).toContain(`http://localhost:8787${path}`);
    const page = await h.request(path);
    expect(page.status).toBe(200);
    expect(await page.text()).toContain("Pak Joko");
  });

  test("old ?to= links and edited names redirect to the current address", async () => {
    const { code, path } = await guestOn("tautan-lama", "Bu Sari");
    const legacy = await h.request(`/u/tautan-lama?to=${code}`);
    expect(legacy.status).toBe(301);
    expect(legacy.headers.get("Location")).toBe(path);
    const lower = await h.request(`/u/tautan-lama?to=${code.toLowerCase()}`);
    expect(lower.headers.get("Location")).toBe(path);
    const renamed = await h.request(`/u/tautan-lama/presiden-${code.toLowerCase()}`);
    expect(renamed.status).toBe(301);
    expect(renamed.headers.get("Location")).toBe(path);
  });

  test("a made-up name or unknown code shows nobody's name", async () => {
    await guestOn("tautan-palsu", "Pak Joko");
    for (const segment of ["presiden", "presiden-zzzzzzzz", "pak-joko-22222222"]) {
      const res = await h.request(`/u/tautan-palsu/${segment}`);
      expect(res.status).toBe(302);
      expect(res.headers.get("Location")).toBe("/u/tautan-palsu");
    }
    const legacy = await h.request("/u/tautan-palsu?to=SALAH");
    expect(legacy.headers.get("Location")).toBe("/u/tautan-palsu");
  });

  test("responses from the guest page come back to the guest address", async () => {
    const { code, path } = await guestOn("tautan-balas", "Pak Joko");
    const res = await h.request("/u/tautan-balas/rsvp", { form: { to: code, attendance: "yes", pax: "1" } });
    expect(res.headers.get("Location")).toStartWith(`${path}?msg=ok_rsvp`);
  });
});
