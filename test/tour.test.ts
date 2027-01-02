import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync, readFileSync, statSync } from "node:fs";
import { OCCASION_FORMATS } from "../src/domain/page-formats";
import { POP_UP_FORMATS, POP_UP_THEMES, TOUR_THEMES } from "../src/domain/themes";
import { createHarness, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const text = async (path: string) => (await h.visit(path)).text();
const roomsOf = (html: string) => html.split(/(?=<section id="room-\d)/).slice(1);
const kindOf = (room: string) => /data-room="(\w+)"/.exec(room)?.[1];

describe("T-134, T-138, T-140 the walks in 3D", () => {
  test.each([...TOUR_THEMES])("%s: every part of an invitation has its room, once, and the button and dots lead to each", async (theme) => {
    const html = await text(`/demo/wedding/${theme}/scroll`);
    const rooms = roomsOf(html);
    expect(kindOf(rooms[0] ?? "")).toBe("curtain");
    expect(rooms.map(kindOf).filter((kind) => kind === "wall")).toHaveLength(2);
    expect(kindOf(rooms.at(-1) ?? "")).toBe("seat");
    for (const part of ["events", "gallery", "gifts", "rsvp", "wishes"]) expect(rooms.filter((room) => room.includes(`id="${part}"`))).toHaveLength(1);
    expect(html.match(/<a href="#room-\d+"/g)).toHaveLength(rooms.length);
    expect(html).toContain("data-tour-next");
    // The song is played from the seat of honor, and the page can be read without the walk.
    expect(rooms.at(-1)).toContain("data-music");
    expect(html).toMatch(/<nav hidden[^>]*data-tour-nav/);
  });

  test("other themes and other formats stay pages without a walk", async () => {
    for (const path of ["/demo/wedding/jawa/scroll", ...TOUR_THEMES.flatMap((theme) => [`/demo/wedding/${theme}/envelope`, `/demo/birthday_card/${theme}/fold`])]) {
      const response = await h.visit(path);
      expect(response.status).toBe(200);
      expect(await response.text()).not.toContain("data-tour-rooms");
    }
  });

  test("who sends an answer comes back to the room of that answer", async () => {
    const slug = "rumah-jawa";
    const cookie = await h.signUp("rumah@example.com");
    const editor = await h.createPage(cookie, "wedding", slug);
    await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Raka <b>Pratama</b>" } });
    await h.request(`${editor}/people`, { cookie, json: { role: "bride", fullName: "Nadia Safitri" } });
    await h.request(`${editor}/events`, { cookie, json: { title: "Akad", startsAt: "2027-02-13T09:00", timezone: "Asia/Jakarta", venueName: "Pendopo", address: "Jl. Mawar 1" } });
    await h.db.prepare("UPDATE pages SET template_id = (SELECT id FROM templates WHERE code = 'invitation-gebyok'), format = 'scroll', status = 'published', published_at = created_at WHERE slug = ?").bind(slug).run();
    const page = await text(`/u/${slug}`);
    // Without portraits there are no walls; the couple is read before a curtain, and names stay text.
    expect(roomsOf(page).map(kindOf)).not.toContain("wall");
    expect(page).toContain("Raka &lt;b&gt;Pratama&lt;/b&gt;");
    for (const [message, id] of [["ok_rsvp", "rsvp"], ["ok_wish", "wishes"]]) {
      const html = await text(`/u/${slug}?msg=${message}`);
      expect(html).toContain("data-tour-flash");
      expect(html).toContain(`data-answer="${id}"`);
      expect(roomsOf(html).some((room) => room.includes(`id="${id}"`))).toBe(true);
    }
  });

  test("three.js is only in its own file, and the reliefs it asks for are there and light", () => {
    const LIGHTEST = 160 * 1024;
    const source = readFileSync("src/client/tours/gebyok.ts", "utf8");
    const names = new Set([...source.matchAll(/panel\(\w+, "(\w+)"/g)].map(([, name]) => name));
    expect(names.size).toBe(5);
    for (const name of names) {
      const file = `public/assets/gebyok/${name}.jpg`;
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeLessThan(LIGHTEST);
    }
    // The page asks for a file named after its theme.
    for (const theme of TOUR_THEMES) {
      expect(readFileSync(`src/client/tours/${theme}.ts`, "utf8")).toContain("export const start");
      expect(readFileSync("package.json", "utf8")).toContain(`src/client/tours/${theme}.ts`);
    }
    for (const file of ["app", "tour", "lazy"]) expect(readFileSync(`src/client/${file}.ts`, "utf8")).not.toMatch(/from "three"/);
  });
});

describe("T-139, T-140 envelope, book, folded card and sheet in 3D", () => {
  const DEMOS = { envelope: "wedding", book: "wedding", fold: "thank_you", sheet: "khitanan" } as const;
  const STAGES = { envelope: "envelope-stage", book: "book-stage", fold: "fold-stage", sheet: "sheet-ground" } as const;

  test.each([...POP_UP_THEMES])("%s: each of the four asks for the picture, and everything to read is on the page without it", async (theme) => {
    for (const [format, occasion] of Object.entries(DEMOS)) {
      const html = await text(`/demo/${occasion}/${theme}/${format}`);
      expect(html).toContain(`data-pops="${theme}"`);
      expect(html).toContain(STAGES[format as keyof typeof STAGES]);
      expect(html).toContain('id="inside"');
      expect(html).not.toContain("popup-canvas");
    }
  });

  test("other formats and other themes do not ask for it", async () => {
    for (const path of [...POP_UP_THEMES.map((theme) => `/demo/wedding/${theme}/scroll`), "/demo/wedding/jawa/envelope", "/demo/wedding/jawa/book"]) expect(await text(path)).not.toContain("data-pops");
  });

  test("the formats exist, and every theme has its own file that the build makes", () => {
    const known = new Set(Object.values(OCCASION_FORMATS).flat());
    for (const format of POP_UP_FORMATS) expect(known.has(format)).toBe(true);
    for (const theme of POP_UP_THEMES) {
      expect(readFileSync(`src/client/popups/${theme}.ts`, "utf8")).toContain("export async function start");
      expect(readFileSync("package.json", "utf8")).toContain(`src/client/popups/${theme}.ts`);
    }
    for (const file of ["popup", "device"]) expect(readFileSync(`src/client/${file}.ts`, "utf8")).not.toMatch(/from "three"/);
  });
});
