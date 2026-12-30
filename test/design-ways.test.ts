import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { type CardDesign, cardSchema, FLOWS, hasOwnSizes, MAX_ELEMENTS, SHEET_HEIGHTS, SHEET_WIDTH } from "../src/domain/design/model";
import { coupleOf, ownSamples, ownSamplesIn, sampleDesign, SAMPLES } from "../src/domain/design/samples";
import { longDesign } from "../src/domain/design/sections";
import { addSection, cardOf, hasOpener, inPlaceOf, longCardOf, openingOf, openingsFor, withFlow, withOpening } from "../src/domain/design/sheets";
import { designCss, envelopeSheet, fittedSize } from "../src/domain/design/style";
import { createHarness, type Harness } from "./harness";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
}, 60_000);
afterAll(async () => {
  await h.dispose();
}, 60_000);

const words = { title: "The Wedding of", dear: "Dear", you: "you", locale: "en", people: "", about: "couple" as const, opening: "Please join us.", closing: "Thank you.", buttons: { rsvp: "RSVP", map: "Map", calendar: "Calendar", gifts: "Gifts", wishes: "Wishes", open: "Open" }, does: "rsvp" as const };
const long = longCardOf(...longDesign("bali", words));
const demo = async (path: string) => (await h.request(`/demo/design/${path}`, { headers: { "accept-language": "en" } })).text();

describe("T-130 ways to read and open a drawing", () => {
  test("a design of before has no opening, and nothing unknown is saved", () => {
    const { opening: _, ...old } = long;
    expect(cardSchema.parse(old).opening).toBeUndefined();
    expect(cardSchema.safeParse({ ...long, opening: "door" }).success).toBe(false);
    for (const flow of FLOWS) expect(cardSchema.safeParse(withOpening(withFlow(long, flow), "envelope")).success).toBe(true);
  });

  test("sheets below each other keep their height; in a book they are all as tall as the cover, with borders still at the edge", () => {
    expect(withFlow(long, "fold").sheets).toBe(long.sheets);
    const book = withFlow(long, "book");
    expect(book.sheets.every(({ size }) => size === undefined)).toBe(true);
    for (const { elements } of book.sheets)
      for (const element of elements) {
        if (element.type !== "decor" || element.x > 0 || element.w < SHEET_WIDTH) continue;
        expect(element.y <= 0 || element.y + element.h >= SHEET_HEIGHTS.tall).toBe(true);
      }
    const section = longDesign("bali", words)[1];
    if (!section) throw new Error("no section");
    expect(addSection(book, 0, section)?.card.sheets[1]?.size).toBeUndefined();
    expect(addSection(withFlow(long, "fold"), 0, section)?.card.sheets[1]?.size).toBe("square");
  });

  test("another sample is read and opened as the one before it", () => {
    const next = inPlaceOf(withOpening(withFlow(long, "book"), "envelope"), longDesign("java", words));
    expect([next.flow, next.opening, hasOwnSizes(next)]).toEqual(["book", "envelope", false]);
  });

  test("the cake is only on a birthday card, and the open button only where it opens something", () => {
    expect(openingsFor("birthday_card")).toEqual(["envelope", "cake"]);
    expect(openingsFor("wedding")).toEqual(["envelope"]);
    expect(openingOf(withOpening(long, "cake"), "wedding")).toBeUndefined();
    const opens = (card: CardDesign) => hasOpener(card, "wedding");
    expect([opens(long), opens(withOpening(long, "envelope")), opens(withFlow(long, "fold")), opens(withFlow(long, "book")), opens(withFlow(cardOf(sampleDesign("love", { ...words, message: "Hi" })), "fold"))]).toEqual([true, false, true, false, false]);
  });

  test("a folded or bound card has the message inside, once", () => {
    for (const sample of SAMPLES) {
      const card = cardOf(...coupleOf(sample, { title: "Happy birthday", message: "All the best to you.", dear: "Dear", you: "you", locale: "en" }));
      expect(cardSchema.safeParse(card).success).toBe(true);
      const texts = card.sheets.map(({ elements }) => elements.flatMap((element) => (element.type === "text" ? [element.text] : [])).join("|"));
      expect(texts[0]).not.toContain("All the best");
      expect(texts[1]).toContain("All the best");
    }
  });

  test("a long pair of names gets large letters on two lines", () => {
    const names = { guest: null, sender: "", people: "Bagas Pratama & Anindya Lestari" };
    const title = long.sheets[0]?.elements.find((element) => element.type === "text" && element.text.includes("people"));
    if (title?.type !== "text") throw new Error("no names");
    expect(title.lines).toBe(2);
    expect(fittedSize(title, names)).toBeGreaterThan(80);
    expect(fittedSize(title, { ...names, people: "Raden Ajeng Larasati Kusumaningrum & Dimas Prakoso Wijaya" })).toBeLessThan(fittedSize(title, names));
  });

  test("around the closed envelope lies what the first sheet has at its edges, and none of its words", () => {
    for (const sample of SAMPLES) {
      const card = withOpening(longCardOf(...longDesign(sample, words)), "envelope");
      const elements = envelopeSheet(card)?.elements ?? [];
      expect(elements.filter(({ type }) => type === "text" || type === "button" || type === "photo")).toEqual([]);
      expect(elements.some(({ id }) => card.sheets.some((sheet) => sheet.elements.some((other) => other.id === id)))).toBe(false);
    }
    expect(envelopeSheet(withOpening(long, "envelope"))?.elements.length).toBeGreaterThan(0);
  });

  test("a cover has depth: the words and their paper stand still, and nothing leaves a gap at the edge", () => {
    const names = { guest: null, sender: "", people: "Raka & Nadia" };
    for (const sample of SAMPLES) {
      const card = longCardOf(...longDesign(sample, words));
      const css = designCss(card, names);
      const cover = card.sheets[0]?.elements ?? [];
      for (const element of cover) {
        const moves = css.match(new RegExp(`#dz-${element.id}\\{[^}]*`))?.[0].includes("--lean-x") ?? false;
        const isWave = element.type === "shape" && element.shape === "wave";
        if ("font" in element || (!isWave && element.x <= 0 && element.x + element.w >= SHEET_WIDTH)) expect({ sample, id: element.id, moves }).toEqual({ sample, id: element.id, moves: false });
      }
      // Only the cover: what is read further down stays where it is.
      const inside = new Set(card.sheets.slice(1).flatMap(({ elements }) => elements.map(({ id }) => id)));
      expect([...css.matchAll(/#dz-([^{ >]+)\{[^}]*--lean-x/g)].filter(([, id]) => inside.has(id ?? ""))).toEqual([]);
    }
    expect(designCss(longCardOf(...longDesign("balloons", words)), names)).toContain("--lean-x");
  });

  test("guests get the book, the folded card, the envelope and the cake", async () => {
    const [plain, book, fold, envelope, cake, both] = await Promise.all([demo("wedding/bali"), demo("wedding/bali?flow=book"), demo("wedding/bali?flow=fold"), demo("wedding/bali?opening=envelope"), demo("birthday_card/balloons?opening=cake"), demo("eid_fitr/ketupat?flow=fold&opening=envelope")]);
    expect(plain).toContain("data-long-cover");
    expect(book).toContain('class="drawn-book"');
    expect(book?.match(/class="book-page"/g)?.length).toBeGreaterThan(3);
    expect(book).not.toContain('href="#inside"');
    expect(fold).toContain('class="door-inside" id="inside"');
    expect(envelope).toContain('<div id="inside" data-opened');
    // The envelope opens the page, so the cover has no button for it, and every id is there once.
    expect(envelope?.match(/href="#inside"/g)).toHaveLength(1);
    expect(cake).toContain('data-cake="lit"');
    expect(both).toContain('class="door-inside"');
    for (const html of [plain, book, fold, envelope, cake, both]) {
      const ids = [...(html ?? "").matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
      expect(new Set(ids).size).toBe(ids.length);
      expect(html?.match(/<h1/g)).toHaveLength(1);
    }
    // What this occasion does not have is left out.
    const unknown = await demo("wedding/bali?opening=cake&flow=nonsense");
    expect(unknown).toContain("data-long-cover");
    expect(unknown).not.toContain("data-cake");
    const page = await (await h.request("/catalog/birthday_card/design-balloons")).text();
    for (const query of ["flow=book", "flow=fold", "opening=envelope", "opening=cake"]) expect(page).toContain(`/demo/design/birthday_card/balloons?${query}"`);
  });

  test("the sheets of a book leave room for the edge", () => {
    expect(designCss(withFlow(long, "book"), { guest: null, sender: "" })).toContain("100vw - 2rem");
    expect(designCss(withFlow(long, "fold"), { guest: null, sender: "" })).toContain("orientation:landscape");
  });
});

describe("T-131 designs after a country", () => {
  test("what is at home in a language comes first there, and nothing gets lost", () => {
    expect(ownSamplesIn("christmas", "ar")[0]).toBe("cedar");
    expect(ownSamplesIn("christmas", "ms")[0]).toBe("kampung");
    expect(ownSamplesIn("lunar_new_year", "ko")[0]).toBe("seollal");
    expect(ownSamplesIn("eid_fitr", "ja")).toEqual([...ownSamples("eid_fitr")]);
    expect(ownSamplesIn("eid_fitr", "en").toSorted()).toEqual([...ownSamples("eid_fitr")].toSorted());
  });

  test("every design leaves room to add something", () => {
    for (const sample of SAMPLES) expect(sampleDesign(sample, { title: "Hello", message: "Hi", dear: "Dear", you: "you", locale: "en" }).elements.length).toBeLessThanOrEqual(MAX_ELEMENTS - 6);
  });
});
