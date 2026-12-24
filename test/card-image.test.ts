import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { excerpt, IMAGE_SHAPES, IMAGE_SIZES, isImageShape } from "../src/domain/card-image";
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

const event = (title: string, startsAt: string, isPrivate: boolean) => ({ title, startsAt, timezone: "Asia/Jakarta", venueName: `Gedung ${title}`, address: "Jl. Mawar 1", isPrivate });
const imageOf = (editor: string, shape = "story") => `${editor.replace("/api/v1/pages/", "/dashboard/p/")}/image?shape=${shape}`;

/** A wedding with an akad for selected guests before the open reception. */
async function wedding(slug: string, options?: { isPaid: boolean }) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug, options);
  const send = (path: string, json: unknown, method = "POST") => outcome(h.request(`${editor}${path}`, { method, cookie, json }));
  expect(await send("/people", { role: "groom", fullName: "Budi Santoso" })).toBe("ok");
  expect(await send("/events", event("Akad", "2027-02-13T08:00", true))).toBe("ok");
  expect(await send("/events", event("Resepsi", "2027-02-13T19:00", false))).toBe("ok");
  expect(await send("/details", { lockVersion: 0, title: "Budi & Ani", senderName: "", openingText: "", closingText: "", allowWishes: true, locale: "id" }, "PUT")).toBe("ok");
  const picture = async (shape?: string) => (await h.request(imageOf(editor, shape), { cookie })).text();
  return { cookie, editor, send, picture };
}

describe("T-053 text and shapes", () => {
  test("a long text is cut between words, or between characters where a script has no spaces", () => {
    expect(excerpt("  Selamat Natal  ", 20)).toBe("Selamat Natal");
    expect(excerpt("Semoga damai, dan sukacita", 16)).toBe("Semoga damai…");
    expect(excerpt("新年快乐万事如意", 4)).toBe("新年快乐…");
    expect([...excerpt("🎉🎉🎉🎉", 2)]).toEqual(["🎉", "🎉", "…"]);
  });

  test("both shapes come out 1080 pixels wide", () => {
    expect(IMAGE_SHAPES.map((shape) => IMAGE_SIZES[shape].width * IMAGE_SIZES[shape].scale)).toEqual([1080, 1080]);
    expect(["story", "square", "poster", undefined].map(isImageShape)).toEqual([true, true, false, false]);
  });
});

describe("T-053 the card to save as a picture", () => {
  test("is there once the page is published, for its members only", async () => {
    const { cookie, editor, send } = await wedding("gambar-terbit");
    expect((await h.request(imageOf(editor), { cookie })).status).toBe(404);
    expect(await send("/publish", {})).toBe("ok");
    expect((await h.request(imageOf(editor), { cookie })).status).toBe(200);
    const stranger = await h.signUp("gambar-orang-lain@example.com");
    expect((await h.request(imageOf(editor), { cookie: stranger })).status).toBe(404);
    expect((await h.request(imageOf(editor))).status).not.toBe(200);
  });

  test("shows the open event and the address, and keeps the private event out", async () => {
    const { send, picture } = await wedding("gambar-acara");
    expect(await send("/publish", {})).toBe("ok");
    const html = await picture();
    expect(html).toContain('data-shape="story"');
    expect(html).toContain("Budi &amp; Ani");
    expect(html).toContain("Gedung Resepsi");
    expect(html).not.toContain("Akad");
    expect(html).toContain("localhost:8787/u/gambar-acara");
    expect(html).not.toContain("Dibuat dengan");
    expect(html).not.toContain("style=");
    expect(await picture("square")).toContain('data-shape="square"');
    expect(await picture("poster")).toContain('data-shape="story"');
  });

  test("carries the watermark while something is unpaid", async () => {
    const { picture } = await wedding("gambar-belum-bayar", { isPaid: false });
    await h.db.prepare("UPDATE pages SET status = 'published' WHERE slug = 'gambar-belum-bayar'").run();
    expect(await picture()).toContain("Dibuat dengan");
  });

  test("a greeting card shows its message and sender, without an address", async () => {
    const cookie = await h.signUp("gambar-kartu@example.com");
    const editor = await h.createPage(cookie, "christmas", "gambar-kartu");
    await h.db.prepare("UPDATE pages SET status = 'published', title = 'Selamat Natal', message = 'Damai di hati', sender_name = 'Keluarga Wijaya' WHERE slug = 'gambar-kartu'").run();
    const html = await (await h.request(imageOf(editor), { cookie })).text();
    expect(html).toContain("Damai di hati");
    expect(html).toContain("Keluarga Wijaya");
    expect(html).not.toContain("/u/gambar-kartu");
  });

  test("only our own dashboard may frame it, and the dashboard may show a picture from memory", async () => {
    const { cookie, editor, send } = await wedding("gambar-bingkai");
    expect(await send("/publish", {})).toBe("ok");
    const policy = (await h.request(imageOf(editor), { cookie })).headers.get("Content-Security-Policy");
    expect(policy).toContain("frame-ancestors 'self'");
    expect(policy).not.toContain("blob:");
    expect((await h.request("/app/")).headers.get("Content-Security-Policy")).toContain("img-src 'self' data: blob:");
  });
});
