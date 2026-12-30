import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ornamentPicture } from "../scripts/ornaments";
import { cardIssues, designIssues } from "../src/domain/design/checks";
import { withFrame } from "../src/domain/design/edit";
import { aboutOf, personsOf } from "../src/domain/design/event";
import { type ButtonAction, type CardDesign, cardSchema, fillText, newPhoto, PERSON_TOKENS, sheetOf } from "../src/domain/design/model";
import { framed, KIT_NAMES, ORNAMENT_PARTS } from "../src/domain/design/ornaments";
import { longDesign, SECTIONS, sectionDesign, type SectionWords } from "../src/domain/design/sections";
import { blankDesign, samplesFor } from "../src/domain/design/samples";
import { addSection, cardOf, longCardOf, photosOn, sheetAt, sheetsShown, withFlow, withPhotosOf, withSheet } from "../src/domain/design/sheets";
import { designCss } from "../src/domain/design/style";
import { isOccasion, OCCASIONS } from "../src/domain/occasions";
import { defaultTitle } from "../src/i18n/default-titles";
import { loadDesignTexts } from "../src/i18n/design-texts";
import { LOCALE_CODES } from "../src/i18n/locales";
import { starterText } from "../src/i18n/starter-texts";
import { LONGEST_STEPS, longestWord } from "../src/views/public/formats/kit";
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

const INVITATIONS = Object.keys(OCCASIONS).filter(isOccasion).filter((occasion) => OCCASIONS[occasion].kind === "invitation");
const buttons: Record<ButtonAction, string> = { rsvp: "Hadir", map: "Peta", calendar: "Kalender", gifts: "Hadiah", wishes: "Ucapan", open: "Buka undangan" };
const words: SectionWords = { title: "Pernikahan", dear: "Untuk", you: "kamu", locale: "id", people: "", about: "couple", opening: "Dengan penuh syukur", closing: "Terima kasih", buttons, does: "rsvp" };
const asset = () => crypto.randomUUID();

describe("T-128 the sections of a long invitation", () => {
  test("every one fits in every language and style, without a warning", async () => {
    for (const locale of LOCALE_CODES) {
      const { dear, dearYou, buttonWords } = await loadDesignTexts(locale);
      for (const occasion of INVITATIONS) {
        const { opening, closing } = starterText(locale, occasion);
        for (const sample of samplesFor(occasion)) {
          const card = cardSchema.parse(longCardOf(...longDesign(sample, { ...words, title: defaultTitle(locale, occasion), dear, you: dearYou, locale, about: aboutOf(occasion), opening, closing, buttons: buttonWords })));
          const warned = cardIssues(card, { photoWidths: new Map() }).filter(({ code }) => code !== "empty_frame");
          expect({ locale, occasion, sample, warned }).toEqual({ locale, occasion, sample, warned: [] });
          expect(photosOn(card)).toEqual([]);
          for (const [index] of card.sheets.entries()) {
            const design = sheetAt(card, index);
            const lettered = design?.elements.filter((element) => element.type === "text" || element.type === "button") ?? [];
            // Words side by side are fine, words over words are not.
            for (const [at, one] of lettered.entries()) for (const other of lettered.slice(at + 1)) expect(one.x + one.w <= other.x || other.x + other.w <= one.x || one.y + one.h <= other.y + 1 || other.y + other.h <= one.y + 1).toBe(true);
          }
        }
      }
    }
  });

  test("a long text of the owner still fits its section", () => {
    const long = "Dengan memohon rahmat dan ridho Allah kami mengundang ".repeat(20);
    for (const section of ["opening", "closing"] as const) for (const sample of samplesFor("wedding")) expect(designIssues(sectionDesign(section, sample, { ...words, opening: long, closing: long }), { photoWidths: new Map() })).toEqual([]);
  });

  test("T-129 what is drawn as one stays together on a cover taller than the sheet", () => {
    const card = longCardOf(...longDesign("lamb", words));
    const css = designCss(card, { guest: null, sender: "" });
    const [cover] = card.sheets;
    const groups = Map.groupBy(cover?.elements.filter(({ group }) => group !== null) ?? [], ({ group }) => group);
    expect(groups.size).toBe(7);
    for (const group of groups.values()) for (const { id } of group) expect(css).toMatch(new RegExp(`#dz-${id}\\{[^}]*top:calc\\(100% `));
  });

  test("only the cover opens the page, and a page about its host has no portrait", () => {
    const does = SECTIONS.map((section) => sectionDesign(section, "java", words).elements.flatMap((element) => (element.type === "button" ? [element.does] : [])));
    expect(does).toEqual([["open"], [], [], ["map", "calendar"], [], ["rsvp"]]);
    expect(longDesign("java", words)).toHaveLength(6);
    expect(longDesign("java", { ...words, about: "host" })).toHaveLength(5);
    expect([aboutOf("wedding"), aboutOf("birthday"), aboutOf("gathering")]).toEqual(["couple", "one", "host"]);
  });

  test("people are named one by one, without the hosts", () => {
    const persons = personsOf([{ role: "groom", fullName: "Dimas Prakoso", nickname: "Dimas", parentsText: " Putra Bapak Budi " }, { role: "bride", fullName: "Rani", nickname: null }, { role: "host", fullName: "Budi", nickname: null }], "wedding");
    expect(persons).toEqual([{ name: "Dimas Prakoso", parents: "Putra Bapak Budi" }, { name: "Rani", parents: "" }]);
    expect(fillText({ text: `${PERSON_TOKENS[0].name}|${PERSON_TOKENS[1].name}|${PERSON_TOKENS[0].parents}|${PERSON_TOKENS[1].parents}`, noGuest: "" }, { guest: null, sender: "", persons })).toBe("Dimas Prakoso|Rani|Putra Bapak Budi|");
  });
});

describe("T-128 a card that is one long page", () => {
  const long = longCardOf(sectionDesign("cover", "bali", words), sectionDesign("opening", "bali", words), sectionDesign("gallery", "bali", words));

  test("a design from before stays the way it was", () => {
    const { version, size, sheets } = cardOf(blankDesign(), blankDesign());
    expect(cardSchema.parse({ version, size, sheets })).toMatchObject({ flow: "swipe", size: "tall" });
  });

  test("every sheet keeps its own height, until the pages are swiped", () => {
    expect([0, 1, 2].map((at) => sheetAt(long, at)?.size)).toEqual(["tall", "square", "portrait"]);
    const css = designCss(long, { guest: null, sender: "" });
    expect(css).toContain("aspect-ratio:1080 / 1920");
    expect(css).toContain("aspect-ratio:1080 / 1080");
    const taller = withSheet(long, 1, { ...blankDesign(), size: "portrait" });
    expect([0, 1, 2].map((at) => sheetAt(taller, at)?.size)).toEqual(["tall", "portrait", "portrait"]);
    const swiped = cardSchema.parse(withFlow(long, "swipe"));
    expect([0, 1, 2].map((at) => sheetAt(swiped, at)?.size)).toEqual(["tall", "tall", "tall"]);
    expect(swiped.sheets.every(({ size }) => size === undefined)).toBe(true);
    expect(withFlow(long, "scroll")).toBe(long);
  });

  test("a section goes on an empty sheet or after the one in view", () => {
    const design = sectionDesign("event", "bali", words);
    const after = addSection(long, 0, design);
    expect([after?.at, after?.card.sheets.length]).toEqual([1, 4]);
    expect(cardSchema.safeParse(addSection(after?.card as CardDesign, 1, design)?.card).success).toBe(true);
    expect(addSection({ ...cardOf(blankDesign()), flow: "scroll" }, 0, design)?.card.sheets).toHaveLength(1);
  });

  test("photos come along into another style, and a gallery without any is left out for guests", () => {
    const [first, second] = [asset(), asset()];
    const from = cardOf({ ...blankDesign(), elements: [first, second].map((each) => newPhoto({ x: 0, y: 0, w: 100, h: 100, asset: each })) });
    expect(photosOn(withPhotosOf(long, from))).toEqual([first, second]);
    expect(sheetsShown(long).sheets).toHaveLength(2);
    expect(sheetsShown(withPhotosOf(long, from)).sheets).toHaveLength(3);
  });

  test("on a wider screen the borders and the ground go on to both edges", () => {
    const css = designCss(long, { guest: null, sender: "" });
    const [cover] = long.sheets;
    const band = cover?.elements.find((element) => element.type === "decor" && element.name.endsWith("-band"));
    const button = cover?.elements.find(({ type }) => type === "button");
    expect(css).toContain(`#dzg-${cover?.id}{background:`);
    expect(css).toMatch(new RegExp(`#dz-${band?.id} \\.dz-in\\{width:100vw;[^}]*repeat-x`));
    expect(css).not.toContain(`#dz-${button?.id} .dz-in{width:100vw`);
    // Cards that are swiped keep their sheet.
    expect(designCss(withFlow(long, "swipe"), { guest: null, sender: "" })).not.toContain("100vw;margin");
    expect(designCss(long, { guest: null, sender: "" })).toContain("min(11px,");
    expect(designCss(withFlow(long, "swipe"), { guest: null, sender: "" })).not.toContain("min(11px,");
  });

  test("on a taller screen the borders of the cover stay at its edges", () => {
    const css = designCss(long, { guest: null, sender: "" });
    const cover = long.sheets[0]?.elements ?? [];
    const top = cover.find(({ y, h }) => y <= 0 && h < 1000);
    const bottom = cover.find(({ type, y, h }) => type === "decor" && y > 0 && y + h >= 1920);
    expect(css).toContain(`#dz-${bottom?.id}{left:`);
    expect(css.split(`#dz-${top?.id}{`)[1]?.split("}")[0]).toContain("top:calc(0% + ");
    expect(css.split(`#dz-${bottom?.id}{`)[1]?.split("}")[0]).toContain("top:calc(100% + ");
  });
});

describe("T-128 ornaments", () => {
  test("each is a whole picture in colors of its own", () => {
    for (const kit of KIT_NAMES) {
      for (const part of ORNAMENT_PARTS) expect(ornamentPicture(kit, part)).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="[-\d. ]+">[^]*<\/svg>$/);
      const { photo, frame } = framed(kit, 100, 200, 300);
      expect(photo.x > frame.x && photo.y > frame.y && photo.x + photo.w < frame.x + frame.w && photo.y + photo.h < frame.y + frame.h).toBe(true);
    }
  });
});

test("T-128 a photo in a drawn frame takes the frame along", () => {
  const cover = sectionDesign("cover", "bali", words);
  const photo = cover.elements.find(({ type }) => type === "photo");
  const together = withFrame(cover, new Set([photo?.id ?? ""]));
  expect(cover.elements.filter(({ id }) => together.has(id)).map((element) => (element.type === "decor" ? element.name : element.type))).toEqual(["shape", "bali-divider", "photo", "bali-frame"]);
  // A photo without one stays by itself.
  const single = sectionDesign("gallery", "bali", words);
  const alone = new Set([single.elements.find(({ type }) => type === "photo")?.id ?? ""]);
  expect(withFrame(single, alone)).toBe(alone);
});

describe("T-128 what guests get", () => {
  test("a cover to open, and nothing said twice below it", async () => {
    const cookie = await h.signUp("undangan-panjang@example.com");
    const editor = await h.createPage(cookie, "wedding", "undangan-panjang");
    const send = (path: string, json: unknown, method = "POST") => h.request(`${editor}${path}`, { method, cookie, json: json as Record<string, unknown> });
    expect(await outcome(send("/format", { format: "canvas" }, "PUT"))).toBe("ok");
    for (const [role, fullName] of [["groom", "Dimas Prakoso"], ["bride", "Rani Larasati"]]) expect(await outcome(send("/people", { role, fullName }))).toBe("ok");
    expect(await outcome(send("/events", { title: "Resepsi", startsAt: "2027-02-13T09:00", endsAt: "", timezone: "Asia/Jakarta", venueName: "Gedung Kencana", address: "Jalan Melati 5" }))).toBe("ok");
    const design = { ...longCardOf(...longDesign("minang", words)), look: "minang" };
    expect(await outcome(send("/design", { lockVersion: 0, design }, "PUT"))).toBe("ok");
    await h.db.prepare("UPDATE pages SET granted_items = '{\"invitation\":1}', closing_text = 'Terima kasih' WHERE slug = 'undangan-panjang'").run();
    expect(await outcome(send("/publish", {}))).toBe("ok");
    const html = (await (await h.request("/u/undangan-panjang")).text()).replace(/<\/?span[^>]*>/g, "");
    expect(html).toContain('data-flow="scroll"');
    expect(html).toMatch(/<a class="dz-in" data-type="button" dir="auto" href="#inside"[^>]*>\s*Buka undangan/);
    expect(html.indexOf("data-long-cover")).toBeLessThan(html.indexOf('id="inside"'));
    // The gallery waits for photos.
    expect(html.match(/data-sheet[ >=]/g)).toHaveLength(5);
    expect(html.match(/>Dimas Prakoso</g)).toHaveLength(1);
    expect(html.match(/Terima kasih/g)).toHaveLength(1);
    // The event is on the page whole, so it is not told again below; what only the part below has, brings it back.
    expect(html.match(/Jalan Melati 5/g)).toHaveLength(1);
    expect(html).not.toContain('id="events"');
    await h.db.prepare("UPDATE page_events SET dress_code = 'Batik' WHERE page_id = (SELECT id FROM pages WHERE slug = 'undangan-panjang')").run();
    expect(await (await h.request("/u/undangan-panjang")).text()).toContain('id="events"');
    const { designs } = (await (await h.request("/api/v1/designs", { cookie })).json()) as { designs: { front: CardDesign }[] };
    expect(sheetOf({ size: designs[0]?.front.sheets[0]?.size ?? "square" }).height).toBe(1920);
  });
});

describe("T-127 a poster title", () => {
  test("knows its longest word, and the style sheet every step", () => {
    expect(longestWord("Kumpul Trah Kartodikromo")).toBe(12);
    expect(longestWord("Tahun-Baru")).toBe(5);
    expect(longestWord("結婚式のご案内です")).toBeLessThan(2);
    expect(longestWord("")).toBe(1);
    const css = readFileSync("src/formats.css", "utf8");
    for (const step of LONGEST_STEPS) expect(css).toContain(`[data-longest="${step}"] {\n  --longest: ${step};`);
  });
});
