import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync } from "node:fs";
import { encode } from "uqr";
import { cropFrame } from "../src/domain/crop-frame";
import { NAME_FONT_CODES, NAME_FONTS } from "../src/domain/name-fonts";
import { qrArt, QR_SHAPES } from "../src/domain/qr-art";
import { drawable, type ShareCard } from "../src/domain/share-card";
import { STICKER_NAMES } from "../src/domain/stickers";
import { THEME_INK } from "../src/domain/theme-ink";
import { PAGE_THEME_NAMES } from "../src/domain/themes";
import { sharePictures } from "../src/server/share-picture";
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

const EVENT = { title: "Resepsi", startsAt: "2027-06-12T16:00", endsAt: "", timezone: "Asia/Makassar", venueName: "Aula", address: "Jalan Raya" };

/** A page guests can open, with one event. */
async function published(slug: string, event: object = {}) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "birthday", slug);
  await h.request(`${editor}/details`, { method: "PUT", cookie, json: { lockVersion: 0, title: "Ulang tahun Rina", senderName: "Rina", message: "", openingText: "", closingText: "" } });
  await h.request(`${editor}/people`, { cookie, json: { role: "celebrant", fullName: "Rina" } });
  expect(await outcome(h.request(`${editor}/events`, { cookie, json: { ...EVENT, ...event } }))).toBe("ok");
  expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
  return { cookie, editor };
}
const pageOf = async (slug: string) => (await h.request(`/u/${slug}`)).text();

describe("T-076 stickers beside a wish", () => {
  test("every sticker has its picture", () => {
    for (const name of STICKER_NAMES) expect([name, existsSync(`public/stickers/${name}.webp`)]).toEqual([name, true]);
  });

  test("a guest sends one or none, and an unknown one never reaches the page", async () => {
    const { cookie, editor } = await published("stiker");
    const wish = (name: string, sticker?: string) => h.request("/u/stiker/wishes", { form: { name, message: "Selamat", ...(sticker === undefined ? {} : { sticker }) } });
    for (const [name, sticker] of [["Ani", "bouquet"], ["Budi", ""], ["Citra", "../../secret"], ["Dewi", undefined]] as const) expect((await wish(name, sticker)).headers.get("location")).toContain("ok_wish");
    const answers = (await (await h.request(`${editor}/responses`, { cookie })).json()) as { wishes: { name: string; sticker: string | null }[] };
    expect(Object.fromEntries(answers.wishes.map(({ name, sticker }) => [name, sticker]))).toEqual({ Ani: "bouquet", Budi: null, Citra: null, Dewi: null });
    const html = await pageOf("stiker");
    expect(html).toContain('<img src="/stickers/bouquet.webp" alt="💐" width="56"');
    expect(html).not.toContain("secret");
  });
});

describe("T-079 a map of the venue", () => {
  test("the pin becomes a button, and OpenStreetMap hears nothing until it is pressed", async () => {
    await published("peta", { latitude: -8.829, longitude: 115.084 });
    const response = await h.request("/u/peta");
    const html = await response.text();
    expect(html).toContain('data-map="-8.829,115.084"');
    expect(html).not.toContain("tile.openstreetmap.org");
    expect(response.headers.get("content-security-policy")).toContain("img-src 'self' data: https://tile.openstreetmap.org");
  });

  test("half a pin or one off the globe is refused, and no pin shows no map", async () => {
    const { cookie, editor } = await published("tanpa-peta");
    expect(await pageOf("tanpa-peta")).not.toContain("data-map=");
    for (const pin of [{ latitude: 1 }, { longitude: 1 }, { latitude: 91, longitude: 0 }, { latitude: 0, longitude: 181 }, { latitude: "1", longitude: "2" }]) expect([pin, await outcome(h.request(`${editor}/events`, { cookie, json: { ...EVENT, ...pin } }))]).toEqual([pin, "invalid_input"]);
  });

  test("the pin of a private event stays hidden from other guests", async () => {
    const { cookie, editor } = await published("peta-pribadi");
    await h.request(`${editor}/events`, { cookie, json: { ...EVENT, title: "Khusus", isPrivate: true, latitude: 10.5, longitude: 20.5 } });
    expect(await pageOf("peta-pribadi")).not.toContain("10.5,20.5");
  });
});

describe("T-080 lettering", () => {
  test("the owner picks one of ours, and a copy of the page keeps it", async () => {
    const cookie = await h.signUp("huruf@example.com");
    const editor = await h.createPage(cookie, "wedding", "huruf");
    const save = (nameFont: string) => outcome(h.request(`${editor}/name-font`, { method: "PUT", cookie, json: { nameFont } }));
    const preview = async () => (await h.request(previewOf(editor), { cookie })).text();
    expect(await preview()).toContain('data-name-font="classic"');
    expect(await save("comic")).toBe("invalid_input");
    expect(await save("script")).toBe("ok");
    expect(await preview()).toContain('data-name-font="script"');
    await h.request(`${editor}/duplicate`, { cookie, json: { slug: "huruf-2" } });
    expect((await h.db.prepare("SELECT name_font AS font FROM pages WHERE slug = 'huruf-2'").first<{ font: string }>())?.font).toBe("script");
  });

  test("every choice is declared in the style sheet and copied by the build", async () => {
    const css = await Bun.file("src/name-fonts.css").text();
    const build = await Bun.file("package.json").text();
    for (const code of NAME_FONT_CODES.filter((name) => name !== "classic")) {
      expect(css).toContain(`[data-name-font="${code}"]`);
      expect(css).toContain(`font-family: "${NAME_FONTS[code]}";`);
    }
    for (const [, file] of css.matchAll(/\/assets\/fonts\/([\w-]+\.woff2)/g)) expect(build).toContain(String(file));
  });
});

describe("T-081 QR codes in the color of the template", () => {
  test("every color is dark enough on white to be scanned", () => {
    for (const theme of PAGE_THEME_NAMES) {
      const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => Number.parseInt(THEME_INK[theme].slice(at, at + 2), 16) / 255).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
      const contrast = 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
      expect([theme, contrast > 4.5]).toEqual([theme, true]);
    }
  });
});

describe("T-081 QR codes in shapes", () => {
  const address = "https://example.com/u/anna-david";
  /** The dots a path draws, by where each of its lines starts. */
  const cells = (path: string) => new Set([...path.matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => `${Math.floor(Number(x))},${Math.floor(Number(y))}`));

  test("every shape draws every dot of the code and no other", () => {
    const { data, size } = encode(address, { ecc: "M", border: 0 });
    const isFinder = (x: number, y: number) => (y < 7 && (x < 7 || x >= size - 7)) || (y >= size - 7 && x < 7);
    const wanted = data.flatMap((row, y) => row.flatMap((dark, x) => (dark && !isFinder(x, y) ? [`${x},${y}`] : []))).sort();
    for (const shape of QR_SHAPES) {
      const drawn = [...cells(qrArt(address, shape).code)].filter((cell) => !isFinder(...(cell.split(",").map(Number) as [number, number]))).sort();
      expect([shape, drawn]).toEqual([shape, wanted]);
    }
  });

  test("the dots that complete a heart or circle leave white around the code", () => {
    const { size } = encode(address, { ecc: "M", border: 0 });
    for (const shape of ["heart", "circle"] as const) {
      const around = [...cells(qrArt(address, shape).filling)].map((cell) => cell.split(",").map(Number));
      expect(around.length).toBeGreaterThan(50);
      expect(around.filter(([x = 0, y = 0]) => x >= -1 && x <= size && y >= -1 && y <= size)).toEqual([]);
    }
    for (const shape of ["classic", "hearts", "flowers"] as const) expect(qrArt(address, shape).filling).toBe("");
  });
});

describe("T-082 framing a photo", () => {
  test("the chosen area fills the picture, turned or not, and is never enlarged", () => {
    expect(cropFrame(1000, 500, { x: 100, y: 50, width: 400, height: 400 }, 0, 2400)).toEqual({ width: 400, height: 400, scale: 1, originX: 400, originY: 200 });
    const turned = cropFrame(1000, 500, { x: 0, y: 0, width: 500, height: 1000 }, 90, 2400);
    expect([turned.width, turned.height, Math.round(turned.originX), Math.round(turned.originY)]).toEqual([500, 1000, 250, 500]);
    const large = cropFrame(6000, 4000, { x: 0, y: 0, width: 6000, height: 4000 }, 0, 2400);
    expect([large.width, large.height, large.scale]).toEqual([2400, 1600, 0.4]);
  });
});

describe("T-083 the picture beside a shared link", () => {
  const PNG = [0x89, 0x50, 0x4e, 0x47];
  const imageOf = (html: string) => /property="og:image" content="([^"]+)"/.exec(html)?.[1] ?? "";
  const pathOf = (address: string) => address.replace(/^https?:\/\/[^/]+/, "");

  test("only writes what its letters can draw", () => {
    expect(drawable("  Zoë   &  Élan ")).toBe("Zoë & Élan");
    expect(drawable("さくら")).toBe("");
    expect(drawable("a".repeat(90))).toHaveLength(60);
  });

  test("draws a page guests can open, and gets a new address when the template changes", async () => {
    const draw = sharePictures("dist/share");
    if (!draw) throw new Error("Run `bun run build:share` first");
    const cards: ShareCard[] = [];
    h.env.SHARE_PICTURE = (card) => (cards.push(card), draw(card));
    const { cookie, editor } = await published("pratinjau");
    const image = imageOf(await pageOf("pratinjau"));
    const res = await h.request(pathOf(image));
    expect(res.headers.get("content-type")).toBe("image/png");
    expect([...new Uint8Array(await res.arrayBuffer()).slice(0, 4)]).toEqual(PNG);
    expect(cards[0]).toMatchObject({ title: "Ulang tahun Rina", line: expect.stringContaining("2027") });
    expect(imageOf(await pageOf("pratinjau"))).toBe(image);
    expect((await h.request(`${editor}/name-font`, { method: "PUT", cookie, json: { nameFont: "script" } })).status).toBeLessThan(300);
    expect(imageOf(await pageOf("pratinjau"))).not.toBe(image);
  });

  test("a private event keeps its date, and a page nobody can open has no picture", async () => {
    const cards: ShareCard[] = [];
    h.env.SHARE_PICTURE = async (card) => (cards.push(card), new Uint8Array(PNG));
    const { cookie } = await published("rahasia", { isPrivate: true });
    expect((await h.request("/share/rahasia/card.png")).status).toBe(200);
    expect(cards[0]?.line).toBe("");
    await h.createPage(cookie, "birthday", "belum-terbit");
    expect((await h.request("/share/belum-terbit/card.png")).status).toBe(404);
  });

  test("without the drawing files the link still has our own picture", async () => {
    delete h.env.SHARE_PICTURE;
    await published("tanpa-gambar");
    const res = await h.request("/share/tanpa-gambar/card.png");
    expect([res.status, res.headers.get("location")]).toEqual([302, "/brand/share.png"]);
  });
});
