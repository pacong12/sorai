import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { createDb } from "../src/db/client";
import { cardIssues, contrast, designIssues } from "../src/domain/design/checks";
import { photoPlace, slidePhoto } from "../src/domain/design/crop";
import { fromHsv, toHsv } from "../src/domain/design/color";
import { DECOR_NAMES } from "../src/domain/design/decor";
import { DESIGN_FONT_CODES, fontsFor } from "../src/domain/design/fonts";
import { addElements, copiesOf, frameLike, inside, moveLayer, patchElements, readTokens, removeElements, reorder, resizeSheet, showTokens, toggleGroup, withGroups, withoutEmpty, withPhoto, withStyleOf } from "../src/domain/design/edit";
import { addStroke } from "../src/domain/design/ink";
import { alignShift, around, outline, resize, scaleAll, snapMove, spreadShifts, turnTo } from "../src/domain/design/geometry";
import { assetsIn, type CardDesign, cardSchema, type Design, designSchema, fillText, GUEST_TOKEN, MAX_ELEMENTS, MAX_INK, MAX_SHEETS, newDecor, newPhoto, newShape, newText, SHAPES } from "../src/domain/design/model";
import { blankDesign, restyle, sampleDesign, SAMPLES, samplesFor } from "../src/domain/design/samples";
import { addSheet, cardOf, copySheet, elementsOn, moveSheet, photosOn, removeSheet, sheetAt, sheetsShown, withSheet } from "../src/domain/design/sheets";
import { curveOf, designCss, entranceOf, fittedSize, letterDelay, innerStyle, letterPieces, photoStyle, roomFor } from "../src/domain/design/style";
import { OCCASIONS } from "../src/domain/occasions";
import { formatChoices, ownFormats } from "../src/domain/page-formats";
import { loadDesignTexts } from "../src/i18n/design-texts";
import { LOCALE_CODES } from "../src/i18n/locales";
import { clearUnusedAssets } from "../src/modules/design/design.repository";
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

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
const SVG = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
const near = (value: number, expected: number) => expect(Math.abs(value - expected)).toBeLessThan(0.001);

describe("T-103 the sums behind the canvas", () => {
  const box = { x: 100, y: 100, w: 200, h: 100, rotate: 0 };
  const sheet = { width: 1080, height: 1920 };

  test("the outline of a turned box", () => {
    const upright = outline({ ...box, rotate: 90 });
    near(upright.x, 150);
    near(upright.y, 50);
    near(upright.w, 100);
    near(upright.h, 200);
    expect(around([box, { x: 0, y: 0, w: 10, h: 10, rotate: 0 }])).toEqual({ x: 0, y: 0, w: 300, h: 200 });
  });

  test("pulling a handle leaves the opposite corner in place, turned or not", () => {
    expect(resize(box, { sx: 1, sy: 0 }, { x: 50, y: 999 }, { keepRatio: false, min: 12 })).toEqual({ x: 100, y: 100, w: 250, h: 100 });
    expect(resize(box, { sx: -1, sy: -1 }, { x: 20, y: 10 }, { keepRatio: true, min: 12 })).toEqual({ x: 120, y: 110, w: 180, h: 90 });
    const turned = { ...box, rotate: 30 };
    const corner = (b: typeof turned) => {
      const angle = (b.rotate * Math.PI) / 180;
      const [dx, dy] = [-b.w / 2, -b.h / 2];
      return { x: b.x + b.w / 2 + dx * Math.cos(angle) - dy * Math.sin(angle), y: b.y + b.h / 2 + dx * Math.sin(angle) + dy * Math.cos(angle) };
    };
    const [before, after] = [corner(turned), corner({ ...resize(turned, { sx: 1, sy: 1 }, { x: 70, y: 40 }, { keepRatio: false, min: 12 }), rotate: 30 })];
    near(after.x, before.x);
    near(after.y, before.y);
    // It never turns inside out.
    expect(resize(box, { sx: 1, sy: 1 }, { x: -900, y: -900 }, { keepRatio: false, min: 12 })).toMatchObject({ w: 12, h: 12, x: 100, y: 100 });
  });

  test("a moving box clicks to the middle of the sheet and to its neighbours, and says where", () => {
    expect(snapMove({ x: 443, y: 700, w: 200, h: 100 }, [], sheet, 8)).toEqual({ dx: -3, dy: 0, guides: [{ axis: "x", at: 540 }], gaps: [] });
    expect(snapMove({ x: 305, y: 700, w: 60, h: 60 }, [{ x: 300, y: 100, w: 90, h: 50 }], sheet, 8)).toMatchObject({ dx: -5, guides: [{ axis: "x", at: 300 }] });
    expect(snapMove({ x: 200, y: 700, w: 60, h: 60 }, [], sheet, 8)).toEqual({ dx: 0, dy: 0, guides: [], gaps: [] });
  });

  test("keeps the distance that two others have", () => {
    const row = [{ x: 100, y: 100, w: 100, h: 100 }, { x: 250, y: 100, w: 100, h: 100 }];
    expect(snapMove({ x: 404, y: 130, w: 90, h: 90 }, row, sheet, 8)).toMatchObject({ dx: -4, gaps: [{ axis: "x", from: 200, to: 250 }, { axis: "x", from: 350, to: 400 }] });
    const wide = [{ x: 0, y: 100, w: 100, h: 100 }, { x: 400, y: 100, w: 100, h: 100 }];
    expect(snapMove({ x: 197, y: 130, w: 100, h: 90 }, wide, sheet, 8)).toMatchObject({ dx: 3, gaps: [{ from: 100, to: 200 }, { from: 300, to: 400 }] });
    expect(snapMove({ x: 404, y: 900, w: 90, h: 90 }, row, sheet, 8).gaps).toEqual([]);
  });

  test("three or more get equal distances, the outer two stay", () => {
    const boxes = [{ x: 500, y: 0, w: 100, h: 10 }, { x: 0, y: 0, w: 100, h: 10 }, { x: 110, y: 0, w: 100, h: 10 }];
    expect(spreadShifts(boxes, "x")).toEqual([0, 0, 140]);
    expect(spreadShifts(boxes.slice(0, 2), "x")).toEqual([0, 0]);
  });

  test("turning, growing together and lining up", () => {
    expect(turnTo(box, { x: 200, y: 0 })).toBe(0);
    expect(turnTo(box, { x: 400, y: 155 })).toBe(90);
    expect(turnTo(box, { x: 200, y: 400 })).toBe(-180);
    const frame = { x: 0, y: 0, w: 100, h: 100 };
    expect(scaleAll([{ x: 50, y: 50, w: 50, h: 50 }], frame, { sx: 1, sy: 1 }, { x: 100, y: 100 }, 12)).toEqual({ scale: 2, boxes: [{ x: 100, y: 100, w: 100, h: 100 }] });
    expect(alignShift({ x: 10, y: 10, w: 20, h: 20 }, frame, "center")).toEqual({ x: 30, y: 0 });
    expect(alignShift({ x: 10, y: 10, w: 20, h: 20 }, frame, "bottom")).toEqual({ x: 0, y: 70 });
  });
});

describe("T-103 changing a design", () => {
  const at = { x: 0, y: 0, w: 100, h: 100 };
  const [a, b, c] = ["a", "b", "c"].map((id) => newShape({ ...at, id, shape: "rect" })) as [ReturnType<typeof newShape>, ReturnType<typeof newShape>, ReturnType<typeof newShape>];
  const design: Design = { ...blankDesign(), elements: [a, b, c] };
  const order = (next: Design) => next.elements.map(({ id }) => id).join("");

  test("layers move and keep their own order", () => {
    expect(order(reorder(design, new Set(["a"]), "front"))).toBe("bca");
    expect(order(reorder(design, new Set(["a"]), "forward"))).toBe("bac");
    expect(order(reorder(design, new Set(["c"]), "forward"))).toBe("abc");
    expect(order(reorder(design, new Set(["c"]), "backward"))).toBe("acb");
    expect(order(reorder(design, new Set(["b", "c"]), "back"))).toBe("bca");
    expect(order(removeElements(design, new Set(["b"])))).toBe("ac");
  });

  test("a group is picked, copied and taken apart as one", () => {
    const grouped = toggleGroup(design, new Set(["a", "b"]));
    expect([...withGroups(grouped, ["a"])]).toEqual(["a", "b"]);
    const copies = copiesOf(grouped.elements.slice(0, 2), 40);
    expect(copies[0]?.group).toBe(copies[1]?.group ?? "");
    expect(copies[0]?.group).not.toBe(grouped.elements[0]?.group ?? "");
    expect(copies[0]).toMatchObject({ x: 40, y: 40 });
    expect(toggleGroup(grouped, new Set(["a", "b"])).elements.every(({ group }) => group === null)).toBe(true);
  });

  test("a full sheet takes no more, and a new size keeps the middle", () => {
    expect(addElements(design, copiesOf(Array(MAX_ELEMENTS).fill(a), 0))).toBeNull();
    expect(resizeSheet(design, "square").elements[0]?.y).toBe(-420);
    expect(inside(patchElements(design, new Set(["b"]), (element) => ({ ...element, locked: true })), { x: -10, y: -10, w: 200, h: 200 })).toEqual(["a", "c"]);
  });

  test("a layer takes the place it is dropped on", () => {
    expect(order(moveLayer(design, "a", "c"))).toBe("bca");
    expect(order(moveLayer(design, "c", "a"))).toBe("cab");
    expect(moveLayer(design, "a", "a")).toBe(design);
  });

  test("a style goes over, what it says and where it lies does not", () => {
    const from = newText({ ...at, text: "A", color: "#ff0000", effect: "gold", curve: 90, enter: "letters", loop: "sway" });
    expect(withStyleOf(newText({ ...at, x: 50, text: "B" }), from)).toMatchObject({ x: 50, text: "B", color: "#ff0000", effect: "gold", curve: 90, enter: "letters", loop: "sway" });
    // A picture has no letters to come one by one.
    expect(withStyleOf(newDecor({ ...at, name: "bell" }), from)).toMatchObject({ name: "bell", enter: "fade", loop: "sway" });
  });

  test("another photo keeps the frame and forgets what was in view", () => {
    const photo = newPhoto({ ...at, id: "photo1", asset: crypto.randomUUID(), shape: "heart", filter: "mono", zoom: 2, focusX: 10, alt: "Rina", loop: "float" });
    const asset = crypto.randomUUID();
    expect(withPhoto({ ...design, elements: [photo] }, "photo1", asset).elements[0]).toEqual({ ...photo, asset, zoom: 1, focusX: 50, alt: "" });
  });

  test("a frame takes the shape of its photo around the same middle", () => {
    expect(frameLike(newPhoto({ x: 0, y: 0, w: 200, h: 200, asset: crypto.randomUUID() }), { width: 400, height: 100 })).toEqual({ x: -100, y: 50, w: 400, h: 100 });
  });

  test("a whole photo lies inside every shape", () => {
    const photo = newPhoto({ ...at, asset: crypto.randomUUID(), fit: "whole", ground: "#123456" });
    for (const shape of SHAPES) expect(photoStyle({ ...photo, shape })).toMatchObject({ objectFit: "contain" });
    expect(innerStyle(photo)).toEqual({ background: "#123456" });
    expect(photoStyle({ ...photo, fit: "fill" }).objectFit).toBeUndefined();
  });

  test("a photo follows the pointer inside its frame, as far as it reaches", () => {
    const photo = newPhoto({ x: 0, y: 0, w: 200, h: 200, asset: crypto.randomUUID() });
    const wide = { width: 800, height: 400 };
    // It fills the height, so 400 wide: 200 more than the frame.
    expect(photoPlace(photo, wide)).toMatchObject({ x: -100, y: 0, w: 400, h: 200 });
    expect(slidePhoto(photo, wide, { x: 50, y: 80 })).toEqual({ focusX: 25, focusY: 50 });
    expect(slidePhoto(photo, wide, { x: 500, y: 0 }).focusX).toBe(0);
    expect(slidePhoto({ ...photo, rotate: 90 }, wide, { x: 0, y: 50 })).toEqual({ focusX: 25, focusY: 50 });
    expect(slidePhoto({ ...photo, zoom: 2 }, wide, { x: 0, y: -100 }).focusY).toBe(100);
  });

  test("an empty frame costs nothing, warns its owner and stays away from guests", () => {
    const frame = newPhoto({ x: 100, y: 100, w: 300, h: 300, asset: null });
    const empty = designSchema.parse({ ...blankDesign(), elements: [frame] });
    expect(assetsIn(empty)).toEqual([]);
    expect(withoutEmpty(empty).elements).toEqual([]);
    expect(designIssues(empty, { photoWidths: new Map() })).toEqual([{ code: "empty_frame", id: frame.id }]);
  });

  test("lines drawn one after another are one drawing, until the pen changes", () => {
    const pen = { color: "#111111", line: 10 };
    const one = addStroke(blankDesign(), null, [100, 100, 200, 150], pen);
    if (!one) throw new Error("no room");
    expect(one.design.elements[0]).toMatchObject({ x: 95, y: 95, w: 110, h: 60, vw: 110, strokes: [[5, 5, 105, 55]] });
    const two = addStroke(one.design, one.id, [50, 300, 60, 310], pen);
    expect(two?.design.elements).toHaveLength(1);
    // The first line has not moved, though the box around it grew.
    expect(two?.design.elements[0]).toMatchObject({ x: 45, y: 95, strokes: [[55, 5, 155, 55], [5, 205, 15, 215]] });
    expect(addStroke(one.design, one.id, [50, 300], { ...pen, line: 20 })?.design.elements).toHaveLength(2);
    const long = addStroke(blankDesign(), null, Array.from({ length: MAX_INK * 3 }, (_, index) => index % 1000), pen);
    expect(designSchema.safeParse(long?.design).success).toBe(true);
    expect(addStroke({ ...design, elements: copiesOf(Array(MAX_ELEMENTS).fill(a), 0) }, null, [1, 1], pen)).toBeNull();
  });

  test("the owner reads a name where the design holds a token", () => {
    const names = { guest: "Nama tamu", sender: "Nama pengirim", people: "Pemilik acara", date: "Tanggal", time: "Jam", place: "Tempat", event: "Nama acara", address: "Alamat", name1: "Nama 1", parents1: "Orang tua 1", name2: "Nama 2", parents2: "Orang tua 2" };
    expect(showTokens(`Untuk ${GUEST_TOKEN}`, names)).toBe("Untuk [Nama tamu]");
    expect(readTokens("Untuk [Nama tamu]", names)).toBe(`Untuk ${GUEST_TOKEN}`);
  });

  test("colors survive the way through the picker", () => {
    for (const color of ["#ffffff", "#000000", "#e9527c", "#2f6fdb", "#1f7a4d", "#ffd978", "#010203"]) expect(fromHsv(toHsv(color))).toBe(color);
    expect(toHsv("#00ff00")).toEqual({ h: 120, s: 1, v: 1 });
  });

  test("a long guest name gets smaller letters, the owner can refuse", () => {
    const text = newText({ ...at, w: 780, text: `Untuk ${GUEST_TOKEN}`, size: 72 });
    const long = { guest: "Bapak Muhammad Abdurrahman Al-Ghifari dan keluarga", sender: "" };
    expect(fittedSize(text, { guest: "Rina", sender: "" })).toBe(72);
    expect(fittedSize(text, long)).toBeLessThan(50);
    expect(fittedSize({ ...text, fit: false }, long)).toBe(72);
    expect(fittedSize({ ...text, text: "Untuk semua" }, long)).toBe(72);
  });

  test("the editor speaks every language", async () => {
    const shape = (value: unknown): unknown => (typeof value === "object" && value ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shape(inner)])) : typeof value);
    const own = await loadDesignTexts("id");
    for (const locale of LOCALE_CODES) {
      const texts = await loadDesignTexts(locale);
      expect(shape(texts)).toEqual(shape(own));
      expect(JSON.stringify(texts)).not.toContain('""');
      expect([texts.addPhoto(7), texts.deletePhoto(7), texts.picked(7), texts.seconds("7")].every((text) => text.includes("7"))).toBe(true);
    }
  });
});

describe("T-103 a card of several sheets", () => {
  const sheet = (text: string, extra: Design["elements"] = []): Design => ({ ...blankDesign(), elements: [newText({ x: 0, y: 100, w: 500, h: 100, text }), ...extra] });
  const textsOf = (card: CardDesign | undefined) => card?.sheets.map(({ elements: [first] }) => (first?.type === "text" ? first.text : ""));
  const card = cardOf(sheet("a"), sheet("b"), sheet("c"));

  test("sheets are added, copied, moved and removed, and the one that changed comes into view", () => {
    const added = addSheet(card, 0);
    expect([textsOf(added?.card), added?.at]).toEqual([["a", "", "b", "c"], 1]);
    const copied = copySheet(card, 1);
    expect([textsOf(copied?.card), copied?.at]).toEqual([["a", "b", "b", "c"], 2]);
    expect(cardSchema.safeParse(copied?.card).success).toBe(true);
    expect([textsOf(moveSheet(card, 2, 0)?.card), moveSheet(card, 2, 0)?.at]).toEqual([["c", "a", "b"], 0]);
    expect(textsOf(moveSheet(card, 0, 2)?.card)).toEqual(["b", "c", "a"]);
    expect([textsOf(removeSheet(card, 2)?.card), removeSheet(card, 2)?.at]).toEqual([["a", "b"], 1]);
    expect(moveSheet(card, 0, 3)).toBeNull();
    expect(removeSheet(cardOf(sheet("a")), 0)).toBeNull();
  });

  test("ten sheets at most, and every id once on the whole card", () => {
    const [first, ...rest] = Array.from({ length: MAX_SHEETS }, () => blankDesign()) as [Design, ...Design[]];
    const full = cardOf(first, ...rest);
    expect(cardSchema.safeParse(full).success).toBe(true);
    expect(addSheet(full, 0)).toBeNull();
    expect(copySheet(full, 0)).toBeNull();
    expect(cardSchema.safeParse(cardOf(first, ...rest, blankDesign())).success).toBe(false);
    expect(cardSchema.safeParse({ ...full, sheets: [] }).success).toBe(false);
    const twice = sheet("a");
    expect(cardSchema.safeParse(cardOf(twice, twice)).success).toBe(false);
  });

  test("a change stays on its sheet, a new size is for all of them", () => {
    const second = sheetAt(card, 1) as Design;
    const changed = withSheet(card, 1, { ...second, elements: [] });
    expect([changed.sheets[0] === card.sheets[0], changed.sheets[1]?.elements.length]).toEqual([true, 0]);
    const small = withSheet(card, 1, resizeSheet(second, "square"));
    expect(small.size).toBe("square");
    expect(small.sheets.map(({ elements }) => elements[0]?.y)).toEqual([-320, -320, -320]);
  });

  test("guests get the sheets with something on them that is paid for", () => {
    const asset = crypto.randomUUID();
    const photo = newPhoto({ x: 0, y: 0, w: 500, h: 500, asset });
    const mixed = cardOf(sheet("a"), { ...blankDesign(), elements: [photo] }, blankDesign());
    expect(photosOn(mixed)).toEqual([asset]);
    expect(sheetsShown(mixed).sheets).toHaveLength(2);
    expect(textsOf(sheetsShown(mixed, new Set()))).toEqual(["a"]);
    expect(sheetsShown(cardOf(blankDesign())).sheets).toHaveLength(1);
    expect(cardIssues(mixed, { photoWidths: new Map() }).map(({ code, sheet }) => [code, sheet])).toEqual([["empty_sheet", 2]]);
    expect(cardIssues(cardOf(blankDesign()), { photoWidths: new Map() })).toEqual([]);
  });
});

describe("T-103 what a design may hold", () => {
  const words = { title: "Selamat ulang tahun", message: "Semoga panjang umur.", dear: "Untuk", you: "kamu", locale: "id" };

  test("every sample is a valid design without warnings, in every language", () => {
    for (const locale of LOCALE_CODES)
      for (const sample of SAMPLES) {
        const design = designSchema.parse(sampleDesign(sample, { ...words, locale }));
        expect(designIssues(design, { photoWidths: new Map() }).filter(({ code }) => code !== "empty_frame")).toEqual([]);
        const lines = design.elements.filter((element) => element.type === "text");
        for (const [index, line] of lines.entries()) expect(line.y + line.h).toBeLessThanOrEqual(lines[index + 1]?.y ?? 1920);
      }
    expect(designSchema.parse(blankDesign()).elements).toEqual([]);
    for (const locale of LOCALE_CODES) expect([...fontsFor(locale)].sort()).toEqual([...DESIGN_FONT_CODES].sort());
  });

  test("each occasion starts with samples of its own, and a feast stays with its cards", () => {
    expect(samplesFor("christmas")[0]).toBe("christmas");
    expect(samplesFor("lunar_new_year")[0]).toBe("lunar");
    expect(samplesFor("birthday_card")).not.toContain("eid");
    // T-126: drawn for two people who marry.
    for (const sample of ["greenery", "java", "minang", "bali", "nikah", "couple"] as const) {
      expect(samplesFor("wedding").indexOf(sample)).toBeLessThan(samplesFor("wedding").indexOf("elegant"));
      expect(samplesFor("engagement")).toContain(sample);
      // Leaves the couple room to add things of their own.
      expect(sampleDesign(sample, { ...words, invite: { people: "", button: { does: "rsvp", text: "Hadir" } } }).elements.length).toBeLessThanOrEqual(MAX_ELEMENTS - 15);
      for (const occasion of ["birthday", "khitanan", "valentine", "thank_you"]) expect(samplesFor(occasion)).not.toContain(sample);
    }
    // T-129: what is drawn for one moment stays with it.
    expect(samplesFor("eid_fitr").slice(0, 4)).toEqual(["eid", "ketupat", "fanous", "zellige"]);
    for (const sample of ["ketupat", "caps", "lamb"] as const) expect(samplesFor("valentine")).not.toContain(sample);
    for (const occasion of Object.keys(OCCASIONS)) expect(new Set(samplesFor(occasion)).size).toBe(samplesFor(occasion).length);
  });

  test("a new style moves nothing and stays readable", () => {
    for (const locale of ["id", "ja", "ar"])
      for (const from of SAMPLES)
        for (const to of SAMPLES) {
          const before = designSchema.parse(sampleDesign(from, { ...words, locale }));
          const after = designSchema.parse(restyle(before, to, locale));
          expect(designIssues(after, { photoWidths: new Map() }).filter(({ code }) => code !== "empty_frame")).toEqual([]);
          expect(after.elements.map(({ id, x, y, w }) => [id, x, y, w])).toEqual(before.elements.map(({ id, x, y, w }) => [id, x, y, w]));
        }
  });

  test("signs that never start a line bring the letter before them along", () => {
    expect(roomFor("おめでとう", 500, 90)).toBe(1);
    // Five fit, and the comma would be the sixth: the fifth moves down with it.
    expect(roomFor("おめでとう、おめで", 500, 90)).toBe(2);
    expect(roomFor("おめでとう、おめでと", 500, 90)).toBe(3);
    expect(roomFor("Terima kasih", 60, 90)).toBeGreaterThan(20);
  });

  test("a design from before a setting existed still opens", () => {
    const { curve, effect, color2, ...text } = newText({ x: 0, y: 0, w: 100, h: 50, text: "a" });
    const { weather, ...rest } = blankDesign();
    const design = designSchema.parse({ ...rest, elements: [text] });
    expect(design).toMatchObject({ weather, elements: [{ curve, effect, color2 }] });
  });

  test("letters filled with colors keep their tails", () => {
    const style = (effect: "none" | "gradient" | "gold") => designCss(cardOf({ ...blankDesign(), elements: [newText({ x: 0, y: 0, w: 600, h: 100, text: "Anindya", effect })] }), { guest: null, sender: "" });
    for (const effect of ["gradient", "gold"] as const) expect(style(effect)).toMatch(/padding-block:0\.25em;margin-block:-0\.25em/);
    expect(style("none")).not.toContain("padding-block");
  });

  test("a curved text shrinks until it fits its arc, and appears whole", () => {
    const text = newText({ x: 0, y: 0, w: 600, h: 100, size: 100, text: "Hai", curve: 120, enter: "letters" });
    const names = { guest: null, sender: "" };
    expect(curveOf(text, names).size).toBe(100);
    const long = curveOf({ ...text, text: "Selamat ulang tahun untuk semuanya" }, names);
    expect(long.size).toBeLessThan(50);
    expect(long.height).toBeGreaterThan(long.size);
    expect(entranceOf(text)).toBe("fade");
    expect(entranceOf({ ...text, curve: 0 })).toBe("letters");
    // Both halves of the circle, and nearly straight.
    for (const curve of [-180, -5, 5, 180]) expect(curveOf({ ...text, curve }, names).path).not.toContain("NaN");
  });

  test("nothing free-form reaches the style sheet", () => {
    const text = newText({ x: 0, y: 0, w: 100, h: 50, text: "}</style><script>" });
    const design = (element: object): unknown => ({ ...blankDesign(), elements: [element] });
    expect(designCss(cardOf(designSchema.parse(design(text))), { guest: null, sender: "" })).not.toContain("script");
    for (const bad of [{ color: "red;}" }, { id: "a{}b<c" }, { font: "x" }, { enter: "url(x)" }, { size: 9999 }, { x: Number.NaN }, { extra: 1 }]) expect(designSchema.safeParse(design({ ...text, ...bad })).success).toBe(false);
    expect(designSchema.safeParse({ ...blankDesign(), elements: [text, text] }).success).toBe(false);
    const many = Array.from({ length: MAX_ELEMENTS + 1 }, () => newShape({ x: 0, y: 0, w: 50, h: 50, shape: "rect" }));
    expect(designSchema.safeParse({ ...blankDesign(), elements: many }).success).toBe(false);
    expect(new Set(DECOR_NAMES).size).toBe(DECOR_NAMES.length);
  });

  test("a guest without a name gets the words the owner chose", () => {
    const text = { text: `Untuk ${GUEST_TOKEN}, dari {{sender}}`, noGuest: "sahabat" };
    expect(fillText(text, { guest: "Rina $&", sender: "Dito" })).toBe("Untuk Rina $&, dari Dito");
    expect(fillText(text, { guest: null, sender: "Dito" })).toBe("Untuk sahabat, dari Dito");
  });

  test("letters come in turn, joined scripts word by word", () => {
    expect(letterPieces("Hai 👨‍👩‍👧")).toEqual(["H", "a", "i", " ", "👨‍👩‍👧"]);
    expect(letterPieces("عيد مبارك")).toEqual(["عيد ", "مبارك"]);
    expect(letterPieces("a b ".repeat(80))).toHaveLength(160);
    expect(letterDelay({ delay: 1, duration: 1 }, 0, 10)).toBe("1s");
    expect(Number.parseFloat(letterDelay({ delay: 0, duration: 4 }, 159, 160))).toBeLessThanOrEqual(4);
  });

  test("warnings about what a guest would not see well", () => {
    const at = { x: 100, y: 100, w: 400, h: 100 };
    const photo = newPhoto({ x: 100, y: 600, w: 800, h: 600, asset: crypto.randomUUID() });
    const codes = (...elements: Design["elements"]) => designIssues({ ...blankDesign(), elements }, { photoWidths: new Map([[photo.asset ?? "", 300]]) }).map(({ code }) => code);
    expect(codes(newText({ ...at, text: "Hai", color: "#fafafa" }))).toEqual(["low_contrast"]);
    expect(codes(newShape({ x: 0, y: 0, w: 1080, h: 1920, shape: "rect", paint: { type: "solid", color: "#111111" } }), newText({ ...at, text: "Hai", color: "#fafafa" }))).toEqual([]);
    expect(codes(newText({ ...at, text: "Hai", size: 20 }))).toEqual(["small_text"]);
    expect(codes(newText({ ...at, text: " " }))).toEqual(["empty_text"]);
    expect(codes(newText({ ...at, x: 900, text: "Hai" }))).toEqual(["outside"]);
    expect(codes(photo)).toEqual(["blurry_photo"]);
    // Letters on a photo: nobody can tell, so nothing is said.
    expect(codes({ ...photo, w: 300 }, newText({ x: 110, y: 700, w: 200, h: 80, text: "Hai", color: "#ffffff" }))).toEqual([]);
    expect(Math.round(contrast("#000000", "#ffffff"))).toBe(21);
  });

  test("every page can be drawn, and the catalog does not offer it", () => {
    for (const occasion of Object.keys(OCCASIONS)) {
      expect(ownFormats(occasion)).toContain("canvas");
      expect(formatChoices(occasion)).not.toContain("canvas");
    }
  });
});

async function drawnCard(slug: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "birthday_card", slug);
  expect(await outcome(h.request(`${editor}/format`, { method: "PUT", cookie, json: { format: "canvas" } }))).toBe("ok");
  await h.request(`${editor}/details`, { method: "PUT", cookie, json: { lockVersion: 0, title: "Selamat, Rina", senderName: "Dito", openingText: "", closingText: "", locale: "id" } });
  return { cookie, editor };
}

async function upload(cookie: string, bytes: Uint8Array, name = "logo.png") {
  const body = new FormData();
  body.set("file", new File([bytes], name));
  body.set("width", "800");
  body.set("height", "600");
  return h.request("/api/v1/assets", { cookie, multipart: body });
}
const uploadedKey = async (cookie: string) => (await (await upload(cookie, PNG)).json<{ storageKey: string }>()).storageKey;
const save = (cookie: string, editor: string, design: unknown, lockVersion = 0) => h.request(`${editor}/design`, { method: "PUT", cookie, json: { lockVersion, design } });
const sheetWith = (text: string, extra: Design["elements"] = []): Design => ({ ...blankDesign(), elements: [newText({ x: 90, y: 90, w: 900, h: 200, text, enter: "letters" }), ...extra] });
const withText = (text: string, extra: Design["elements"] = []) => cardOf(sheetWith(text, extra));

describe("T-103 a card drawn by its owner", () => {
  test("it goes out once something is on it, and greets each guest by name", async () => {
    const { cookie, editor } = await drawnCard("kanvas-terbit");
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("needs_design");
    expect(await outcome(save(cookie, editor, withText(`Untuk ${GUEST_TOKEN} <b>`)))).toBe("ok");
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
    await h.request(`${editor}/recipients`, { cookie, json: { name: "Rina", phone: "" } });
    const row = await h.db.prepare("SELECT code FROM recipients WHERE name = 'Rina' ORDER BY id DESC").first<{ code: string }>();
    const res = await h.request(`/u/kanvas-terbit/rina-${row?.code.toLowerCase()}`);
    const page = res.status === 200 ? res : await h.request(res.headers.get("location") ?? "");
    const html = await page.text();
    expect(html).toContain('<h1 class="sr-only">Selamat, Rina</h1>');
    expect(html.replace(/<\/?span>/g, "")).toContain("Untuk Rina &lt;b&gt;");
    expect(html).toContain("/assets/fonts/dm-serif-display.css");
    // The page's own style sheet passes the policy by its nonce; nothing else inline does.
    const nonce = /<style nonce="([^"]+)">/.exec(html)?.[1];
    const policy = page.headers.get("content-security-policy") ?? "";
    expect(policy).toContain(`style-src 'self' 'nonce-${nonce}'`);
    expect(policy).not.toContain("unsafe-inline");
    expect((await h.request("/pricing")).headers.get("content-security-policy")).not.toContain("nonce");
    // A message that is already on the card does not follow below it again.
    const read = async (message: string) => {
      await h.db.prepare("UPDATE pages SET message = ? WHERE slug = 'kanvas-terbit'").bind(message).run();
      return (await (await h.request(`/u/kanvas-terbit/rina-${row?.code.toLowerCase()}`)).text()).replace(/<\/?span>/g, "");
    };
    expect((await read("Untuk")).split("Untuk")).toHaveLength(2);
    expect(await read("Sampai jumpa")).toContain("Sampai jumpa");
  });

  test("the list of designs holds the drawn cards of this user, each with its first sheet", async () => {
    const { cookie, editor } = await drawnCard("kanvas-daftar");
    await h.createPage(cookie, "christmas", "bukan-kanvas");
    const list = async (as: string) => (await (await h.request("/api/v1/designs", { cookie: as })).json<{ designs: { slug: string; sheets: number; front: CardDesign | null }[] }>()).designs;
    expect(await list(cookie)).toMatchObject([{ slug: "kanvas-daftar", sheets: 0, front: null }]);
    await save(cookie, editor, cardOf(sheetWith("Depan"), sheetWith("Belakang")));
    const [design] = await list(cookie);
    expect(design?.sheets).toBe(2);
    expect(design?.front?.sheets).toHaveLength(1);
    expect(design?.front?.sheets[0]?.elements[0]).toMatchObject({ text: "Depan" });
    expect(await list(await h.signUp("kanvas-orang-lain@example.com"))).toEqual([]);
    expect((await h.request("/api/v1/designs")).status).toBe(401);
  });

  test("the preview shows the drawing before it is out", async () => {
    const { cookie, editor } = await drawnCard("kanvas-pratinjau");
    await save(cookie, editor, withText("Halo"));
    const html = await (await h.request(previewOf(editor), { cookie })).text();
    expect(html).toContain('class="dz');
    // Another look at the same card leaves the drawing out.
    expect(await (await h.request(`${previewOf(editor)}?format=fold`, { cookie })).text()).not.toContain('class="dz');
  });

  test("several sheets are one row to swipe, without the empty ones", async () => {
    const { cookie, editor } = await drawnCard("kanvas-lembar");
    await h.db.prepare("UPDATE pages SET granted_items = '{\"card\":1}' WHERE slug = 'kanvas-lembar'").run();
    const key = await uploadedKey(cookie);
    const photo = () => newPhoto({ x: 0, y: 300, w: 400, h: 300, asset: key });
    const read = async () => (await h.request(previewOf(editor), { cookie })).text();
    const count = (html: string) => html.split("data-sheet=").length - 1;
    expect(await outcome(save(cookie, editor, cardOf(sheetWith("Sampul"), blankDesign(), sheetWith("Isi", [photo()]))))).toBe("ok");
    const html = await read();
    expect(count(html)).toBe(2);
    expect(html).toContain("1 / 2");
    expect(html.replace(/<\/?span>/g, "")).toMatch(/Sampul[^]*Isi/);
    // The same photo on two sheets is one photo on the bill, after the fifteen that come with the card.
    const included: ReturnType<typeof photo>[] = [];
    for (let added = 0; added < 15; added += 1) included.push(newPhoto({ x: 0, y: 0, w: 90, h: 90, asset: await uploadedKey(cookie) }));
    expect(await outcome(save(cookie, editor, cardOf(sheetWith("a", [photo(), ...included]), sheetWith("b", [photo()])), 1))).toBe("ok");
    const { lines } = await (await h.request(`${editor}/bill`, { cookie })).json<{ lines: { code: string; quantity: number }[] }>();
    expect(lines.filter(({ code }) => code === "photo").map(({ quantity }) => quantity)).toEqual([1]);
    // One sheet needs nothing to turn.
    await save(cookie, editor, withText("satu"), 2);
    expect(count(await read())).toBe(0);
  });

  test("two windows cannot overwrite each other", async () => {
    const { cookie, editor } = await drawnCard("kanvas-dua");
    expect(await (await save(cookie, editor, withText("satu"))).json<{ lockVersion: number }>()).toEqual({ lockVersion: 1 });
    expect(await outcome(save(cookie, editor, withText("telat")))).toBe("conflict");
    expect(await outcome(save(cookie, editor, withText("dua"), 1))).toBe("ok");
    const { design, lockVersion } = await (await h.request(`${editor}/design`, { cookie })).json<{ design: CardDesign; lockVersion: number }>();
    expect(lockVersion).toBe(2);
    expect(elementsOn(design)[0]).toMatchObject({ text: "dua" });
  });

  test("only members of a card reach its drawing", async () => {
    const { cookie, editor } = await drawnCard("kanvas-tamu");
    const stranger = await h.signUp("orang-lain@example.com");
    expect((await h.request(`${editor}/design`, { cookie: stranger })).status).toBe(404);
    expect((await save(stranger, editor, withText("x"))).status).toBe(404);
    expect((await h.request(`${editor}/design`)).status).toBe(401);
  });

  test("a picture is private until a card that shows it is out", async () => {
    const { cookie, editor } = await drawnCard("kanvas-gambar");
    expect(await outcome(upload(cookie, SVG, "x.svg"))).toBe("photo_type");
    const key = await uploadedKey(cookie);
    const stranger = await h.signUp("pengintip@example.com");
    expect((await h.request(`/asset/${key}`)).status).toBe(404);
    expect((await h.request(`/asset/${key}`, { cookie: stranger })).status).toBe(404);
    expect((await h.request(`/asset/${key}`, { cookie })).headers.get("content-type")).toBe("image/png");
    // Knowing the key is not enough to put someone else's picture on a card.
    const other = await h.createPage(stranger, "birthday_card", "kanvas-curi");
    const photo = newPhoto({ x: 0, y: 300, w: 400, h: 300, asset: key });
    expect(await outcome(save(stranger, other, withText("x", [photo])))).toBe("invalid_input");
    expect(await outcome(save(cookie, editor, withText("x", [photo])))).toBe("ok");
    expect((await h.request(`/asset/${key}`)).status).toBe(404);
    await h.request(`${editor}/publish`, { cookie, json: {} });
    const seen = await h.request(`/asset/${key}`);
    expect(seen.status).toBe(200);
    expect(seen.headers.get("content-security-policy")).toContain("sandbox");
  });

  test("a picture in use stays, one that was taken off can go", async () => {
    const { cookie, editor } = await drawnCard("kanvas-hapus");
    const key = await uploadedKey(cookie);
    await save(cookie, editor, withText("x", [newPhoto({ x: 0, y: 300, w: 400, h: 300, asset: key })]));
    const remove = (by: string) => h.request(`/api/v1/assets/${key}`, { method: "DELETE", cookie: by });
    expect(await outcome(remove(cookie))).toBe("asset_in_use");
    expect((await remove(await h.signUp("penghapus@example.com"))).status).toBe(404);
    await save(cookie, editor, withText("x"), 1);
    expect(await outcome(remove(cookie))).toBe("ok");
    expect(await h.media.get(`asset/${key}`)).toBeNull();
  });

  test("photos cost what lies on the card, not what was uploaded", async () => {
    const { cookie, editor } = await drawnCard("kanvas-biaya");
    await h.db.prepare("UPDATE pages SET granted_items = '{\"card\":1}' WHERE slug = 'kanvas-biaya'").run();
    const [first, second, unused] = [await uploadedKey(cookie), await uploadedKey(cookie), await uploadedKey(cookie)] as const;
    const photo = (asset: string) => newPhoto({ x: 0, y: 300, w: 400, h: 300, asset });
    const lines = async () => (await (await h.request(`${editor}/bill`, { cookie })).json<{ lines: { code: string; quantity: number }[] }>()).lines.filter(({ code }) => code === "photo").map(({ quantity }) => quantity);
    // Five photos come with the card.
    const included: ReturnType<typeof photo>[] = [];
    for (let added = 0; added < 15; added += 1) included.push(photo(await uploadedKey(cookie)));
    await save(cookie, editor, withText("x", included));
    expect(await lines()).toEqual([]);
    // The second one goes on first, and twice, which is still one photo.
    await save(cookie, editor, withText("x", [...included, photo(second), photo(second)]), 1);
    expect(await lines()).toEqual([1]);
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("needs_payment");

    await h.db.prepare("UPDATE pages SET granted_items = '{\"card\":1,\"photo\":1}' WHERE slug = 'kanvas-biaya'").run();
    expect(await lines()).toEqual([]);
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
    // Added to a card that is out: guests see it once it is paid for, whatever lies on top.
    h.setNow("2027-01-10T04:00:00.000Z");
    await save(cookie, editor, withText("x", [photo(first), photo(second), ...included]), 2);
    expect(await lines()).toEqual([1]);
    const seen = async () => (await h.request("/u/kanvas-biaya", { cookie })).text();
    expect(await seen()).toContain(second);
    expect(await seen()).not.toContain(first);
    // Taking one off makes room for another.
    await save(cookie, editor, withText("x", [photo(first), ...included]), 3);
    expect(await lines()).toEqual([]);
    expect(await seen()).toContain(first);
    expect(await seen()).not.toContain(unused);
    h.setNow("2027-01-10T03:00:00.000Z");
  });

  test("curves, drawings and weather reach the guest, an empty frame does not", async () => {
    const { cookie, editor } = await drawnCard("kanvas-hidup");
    const curved = newText({ x: 100, y: 300, w: 600, h: 200, text: "Selamat <b>", curve: 90, effect: "gradient" });
    const drawn = addStroke(sheetWith("x", [curved, newPhoto({ x: 0, y: 0, w: 90, h: 90, id: "emptyframe", asset: null })]), null, [10, 10, 60, 60], { color: "#111111", line: 8 });
    if (!drawn) throw new Error("no room");
    expect(await outcome(save(cookie, editor, cardOf({ ...drawn.design, weather: "snow" })))).toBe("ok");
    await h.request(`${editor}/publish`, { cookie, json: {} });
    const html = await (await h.request("/u/kanvas-hidup")).text();
    expect(html).toContain('data-weather="snow"');
    expect(html).toContain(`href="#dzc-${curved.id}"`);
    expect(html).toContain("Selamat &lt;b&gt;</textPath>");
    expect(html).toContain('data-type="draw"');
    expect(html).not.toContain('id="dz-emptyframe"');
    // Guest pages allow no inline styles.
    expect(html.slice(html.indexOf("<article"), html.indexOf("</article>"))).not.toContain(" style=");
  });

  test("the drawing is what link previews show, once the card is open", async () => {
    const { cookie, editor } = await drawnCard("kanvas-tautan");
    const send = (bytes: Uint8Array<ArrayBuffer>, by = cookie) => {
      const form = new FormData();
      form.set("file", new File([bytes], "card.jpg"));
      return h.request(`${editor}/design/picture`, { method: "PUT", cookie: by, multipart: form });
    };
    expect(await outcome(send(JPEG))).toBe("invalid_input");
    await save(cookie, editor, withText("x"));
    expect(await outcome(send(PNG))).toBe("photo_type");
    expect((await send(JPEG, await h.signUp("pelukis@example.com"))).status).toBe(404);
    expect(await outcome(send(JPEG))).toBe("ok");
    const stored = async () => (await h.db.prepare("SELECT picture_key AS key FROM page_designs JOIN pages ON pages.id = page_id WHERE slug = 'kanvas-tautan'").first<{ key: string }>())?.key;
    const before = await stored();
    expect(await h.media.get(`design/${before}`)).not.toBeNull();
    // A newer one takes the place of the old.
    expect(await outcome(send(JPEG))).toBe("ok");
    expect(await h.media.get(`design/${before}`)).toBeNull();
    expect(await h.media.get(`design/${await stored()}`)).not.toBeNull();
    await h.request(`${editor}/publish`, { cookie, json: {} });
    const shared = async () => new Uint8Array(await (await h.request("/share/kanvas-tautan/card.png")).arrayBuffer());
    expect(await shared()).toEqual(JPEG);
    // A card that opens later gives nothing away.
    await h.db.prepare("UPDATE pages SET opens_at = '2027-02-01T08:00', opens_zone = 'Asia/Jakarta' WHERE slug = 'kanvas-tautan'").run();
    expect(await shared()).not.toEqual(JPEG);
  });

  test("a photo on no card goes after a month, one in use never", async () => {
    const { cookie, editor } = await drawnCard("kanvas-bersih");
    const [used, dropped, loose] = [await uploadedKey(cookie), await uploadedKey(cookie), await uploadedKey(cookie)] as const;
    const photo = (asset: string) => newPhoto({ x: 0, y: 300, w: 400, h: 300, asset });
    await save(cookie, editor, withText("x", [photo(used), photo(dropped)]));
    h.setNow("2027-01-25T03:00:00.000Z");
    await save(cookie, editor, withText("x", [photo(used)]), 1);
    const left = async () => (await Promise.all([used, dropped, loose].map((key) => h.media.get(`asset/${key}`)))).map(Boolean);
    const clear = (now: string) => clearUnusedAssets(createDb(h.db), now, h.media);
    await clear("2027-02-10T03:00:00.000Z");
    expect(await left()).toEqual([true, true, false]);
    // Its month starts when it was taken off, not when it was uploaded.
    await clear("2027-02-26T03:00:00.000Z");
    expect(await left()).toEqual([true, false, false]);
    h.setNow("2027-01-10T03:00:00.000Z");
  });

  test("a copy of the card has its own drawing", async () => {
    const { cookie, editor } = await drawnCard("kanvas-asli");
    const key = await uploadedKey(cookie);
    await save(cookie, editor, withText("asli", [newPhoto({ x: 0, y: 300, w: 400, h: 300, asset: key })]));
    const { id } = await (await h.request(`${editor}/duplicate`, { cookie, json: { slug: "kanvas-salinan" } })).json<{ id: number }>();
    await save(cookie, editor, withText("berubah"), 1);
    const { design, assets } = await (await h.request(`/api/v1/pages/${id}/design`, { cookie })).json<{ design: CardDesign; assets: unknown[] }>();
    expect(elementsOn(design)[0]).toMatchObject({ text: "asli" });
    expect(assets).toHaveLength(1);
    // The copy still shows it, so it cannot be deleted from under it.
    expect(await outcome(h.request(`/api/v1/assets/${key}`, { method: "DELETE", cookie }))).toBe("asset_in_use");
  });
});
