import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync, readFileSync, statSync } from "node:fs";
import { TOUR_THEME } from "../src/domain/themes";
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

describe("T-134 the walk through a Javanese house", () => {
  test("every part of an invitation has its room, once, and the button and dots lead to each", async () => {
    const html = await text(`/demo/wedding/${TOUR_THEME}/scroll`);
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
    for (const path of ["/demo/wedding/minang/scroll", `/demo/wedding/${TOUR_THEME}/envelope`, `/demo/birthday_card/${TOUR_THEME}/fold`]) {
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
    const source = readFileSync("src/client/gebyok.ts", "utf8");
    const names = new Set([...source.matchAll(/panel\(\w+, "(\w+)"/g)].map(([, name]) => name));
    expect(names.size).toBe(5);
    for (const name of names) {
      const file = `public/assets/gebyok/${name}.jpg`;
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeLessThan(LIGHTEST);
    }
    for (const file of ["app", "tour", "lazy"]) expect(readFileSync(`src/client/${file}.ts`, "utf8")).not.toMatch(/from "three"/);
  });
});
