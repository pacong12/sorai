import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { inflateSync } from "node:zlib";
import { excerpt, IMAGE_SIZES, isImageShape, PAPER_SIZES } from "../src/domain/card-image";
import { BLEED_MM, picturePdf, rgbRows } from "../src/domain/pdf";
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

  test("both screen shapes come out 1080 pixels wide", () => {
    expect((["story", "square"] as const).map((shape) => IMAGE_SIZES[shape].width * IMAGE_SIZES[shape].scale)).toEqual([1080, 1080]);
    expect(["story", "square", "poster", undefined].map(isImageShape)).toEqual([true, true, false, false]);
  });
});

describe("T-054 the PDF for printing", () => {
  test("paper has at least 300 dots per inch, bleed included, and is not stretched", () => {
    for (const shape of ["a5", "a6"] as const) {
      const { width, height, scale } = IMAGE_SIZES[shape];
      const paper = PAPER_SIZES[shape] ?? { width: 0, height: 0 };
      const across = (width * scale * 25.4) / (paper.width + BLEED_MM * 2);
      const down = (height * scale * 25.4) / (paper.height + BLEED_MM * 2);
      expect(Math.min(across, down)).toBeGreaterThanOrEqual(300);
      expect(Math.abs(across / down - 1)).toBeLessThan(0.002);
    }
  });

  test("the picture keeps every colour, and each object is where the table says", async () => {
    const rgba = new Uint8ClampedArray([250, 10, 0, 255, 5, 200, 30, 255, 1, 2, 3, 255, 255, 255, 255, 255]);
    const packed = new Uint8Array(await new Response(new Blob([rgbRows(rgba, 2, 2)]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
    const bytes = Buffer.from(await picturePdf({ data: packed, width: 2, height: 2, paper: { width: 148, height: 210 } }).arrayBuffer());
    const text = bytes.toString("latin1");
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    // 154 x 216 mm with the bleed; 148 x 210 mm once cut.
    expect(text).toContain("/MediaBox [0 0 436.54 612.28]");
    expect(text).toContain("/TrimBox [8.50 8.50 428.03 603.78]");
    const table = Number(/startxref\n(\d+)/.exec(text)?.[1]);
    expect(text.slice(table, table + 4)).toBe("xref");
    const offsets = [...text.slice(table).matchAll(/^(\d{10}) 00000 n $/gm)].map((row) => Number(row[1]));
    expect(offsets.map((offset) => text.slice(offset, offset + 7))).toEqual([1, 2, 3, 4, 5].map((id) => `${id} 0 obj`));
    const start = text.lastIndexOf("stream\n", text.lastIndexOf("\nendstream") - 1) + 7;
    expect(packed.length).toBe(Number(/\/Columns 2 >> \/Length (\d+)/.exec(text)?.[1]));
    expect([...inflateSync(bytes.subarray(start, start + packed.length))]).toEqual([1, 250, 10, 0, 11, 190, 30, 1, 1, 2, 3, 254, 253, 252]);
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
    // Only paper needs a code to scan.
    expect(html).not.toContain("card-image-code");
    expect(await picture("a5")).toContain("card-image-code");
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
    expect(await (await h.request(imageOf(editor, "a6"), { cookie })).text()).not.toContain("card-image-code");
  });

  test("only our own dashboard may frame it, and the dashboard may show a picture from memory", async () => {
    const { cookie, editor, send } = await wedding("gambar-bingkai");
    expect(await send("/publish", {})).toBe("ok");
    const policy = (await h.request(imageOf(editor), { cookie })).headers.get("Content-Security-Policy");
    expect(policy).toContain("frame-ancestors 'self'");
    expect(policy).toContain("img-src 'self' data: https:");
    expect(policy).not.toMatch(/img-src[^;]*blob:/);
    expect((await h.request("/app/")).headers.get("Content-Security-Policy")).toContain("img-src 'self' data: blob:");
  });
});
