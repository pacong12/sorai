import type { aboutOf } from "./event";
import { defaultFont, DESIGN_FONTS, type DesignFont } from "./fonts";
import { ADDRESS_TOKEN, type ButtonAction, DATE_TOKEN, type Design, type DesignElement, EVENT_TOKEN, GUEST_TOKEN, MAX_TEXT, newButton, newCountdown, newDecor, newId, newPhoto, newShape, newText, type Paint, PEOPLE_TOKEN, PERSON_TOKENS, PLACE_TOKEN, type SheetSize, SHEET_WIDTH, sheetOf, type TextElement, TIME_TOKEN } from "./model";
import { framed, type KitName, type OrnamentName, ratioOf } from "./ornaments";
import { readableOn } from "./palette";
import type { Sample } from "./sample-names";
import { firstOf, largest, LOOKS, NAME_LINES, namesIn, roomOf, sampleDesign, solid } from "./samples";

/** T-128: the parts of an invitation that is one long page. Each is a sheet, made in the style of any sample. */
export const SECTIONS = ["cover", "opening", "people", "event", "gallery", "closing"] as const;
export type Section = (typeof SECTIONS)[number];
export type SectionWords = {
  title: string;
  dear: string;
  /** Instead of a name, for a link without one. */
  you: string;
  locale: string;
  /** Who it is about, once the page says so. */
  people: string;
  about: ReturnType<typeof aboutOf>;
  opening: string;
  closing: string;
  buttons: Readonly<Record<ButtonAction, string>>;
  /** Where the button at the end leads. */
  does: ButtonAction;
};

/** The drawings that go with each sample. */
const KIT_OF: Record<Sample, KitName> = {
  blossom: "rose", party: "party", elegant: "emerald", sunny: "party", night: "navy", love: "rose", christmas: "emerald", eid: "mihrab", lunar: "rose", fireworks: "navy", thanks: "peach", congrats: "navy", polaroid: "hydrangea", portrait: "hydrangea",
  greenery: "lily", java: "jawa", minang: "minang", bali: "bali", nikah: "mihrab", couple: "peach",
  ketupat: "mihrab", fanous: "navy", zellige: "mihrab", plum: "rose", angpao: "rose", wreath: "emerald", village: "navy", bethlehem: "navy", meadow: "lily", airmail: "hydrangea", caps: "party", laurel: "navy", cradle: "hydrangea", lamb: "lily", balloons: "party", rings: "peach",
  truckart: "party", mehndi: "mihrab", najd: "mihrab", sadu: "peach", cedar: "navy", kampung: "lily", parol: "navy", tet: "rose", seollal: "hydrangea", shophouse: "rose", varsity: "navy", teacup: "peach",
};
/** Not everybody wants a picture of the two there, so the names stand in the arch instead. */
const NO_PHOTO: readonly Sample[] = ["nikah", "eid"];

type Row = { height: number; make: (y: number) => DesignElement | DesignElement[] };
/** One below the other, in the middle of the room there is. */
function stack(top: number, bottom: number, gap: number, rows: readonly Row[]): DesignElement[] {
  const used = rows.reduce((sum, { height }) => sum + height, 0);
  // What is left over goes between them, as far as they still belong together.
  const between = Math.min(gap * 1.6, Math.max(gap * 0.4, (bottom - top - used) / Math.max(1, rows.length - 1)));
  let y = top + Math.max(0, (bottom - top - used - between * (rows.length - 1)) / 2);
  return rows.flatMap(({ height, make }) => {
    const made = make(Math.round(y));
    y += height + between;
    return made;
  });
}

export function sectionDesign(section: Section, sample: Sample, words: SectionWords): Design {
  const look = LOOKS[sample];
  if (section === "cover" && look.isCover) return sampleDesign(sample, { ...words, message: "", invite: { people: words.people, button: { does: "open", text: words.buttons.open } } });
  const kit = KIT_OF[sample];
  const fonts = { title: defaultFont(words.locale, look.title), body: defaultFont(words.locale, look.body) };
  // Joined and hand-drawn letters reach further up and down than others.
  const leading = fonts.title === "brush" || fonts.title === "arabic" ? 1.45 : 1.15;
  const isPaper = section === "opening" || section === "event" || section === "closing";
  const background: Paint = isPaper ? look.panel : look.background;
  const ground = firstOf(background);
  const heading = readableOn(ground, [look.heading, ...(isPaper ? [firstOf(look.background)] : []), ...look.accents, firstOf(look.panel), look.soft, look.ink]);
  const ink = readableOn(ground, [look.ink, look.soft, look.heading]);
  const size: SheetSize = section === "cover" ? "tall" : section === "opening" ? "square" : "portrait";
  const { height } = sheetOf({ size });

  const text = (x: number, w: number, h: number, most: number, content: string, extra: Partial<TextElement> & { font?: DesignFont } = {}): Row => {
    const font = extra.font ?? fonts.body;
    const lines = extra.leading ?? 1.4;
    // Some letters look a size smaller than others.
    const fitted = largest(roomOf(content), font, w, h, lines, font === "slender" ? Math.round(most * 1.2) : most, 28);
    return { height: fitted.height, make: (y) => newText({ x, y, w, h: Math.round(fitted.height), text: content, size: fitted.size, color: ink, ...extra, font, leading: lines }) };
  };
  const title = (x: number, w: number, h: number, most: number, content: string, extra: Partial<TextElement> = {}) => text(x, w, h, most, content, { font: fonts.title, color: heading, leading, ...extra });
  const people = (x: number, w: number, h: number, lines: number): Row => {
    const { size, height } = namesIn(h, leading, 140, lines);
    return { height, make: (y) => newText({ x, y, w, h: Math.round(height), text: PEOPLE_TOKEN, size, lines, color: heading, font: fonts.title, leading, enter: "letters", delay: 0.7 }) };
  };
  const picture = (part: "divider" | "band" | "scene", x: number, y: number, w: number, extra = {}) => {
    const name: OrnamentName = `${kit}-${part}`;
    return newDecor({ name, x, y, w, h: Math.round(w * ratioOf(name)), ...extra });
  };
  const divider = (w: number, delay = 0): Row => ({ height: w * ratioOf(`${kit}-divider`), make: (y) => picture("divider", (SHEET_WIDTH - w) / 2, y, w, { enter: "zoom", delay }) });
  const button = (does: ButtonAction, x: number, y: number, w: number, delay: number) => newButton({ does, text: words.buttons[does], x, y, w, h: 108, size: 42, font: fonts.body, bold: DESIGN_FONTS[fonts.body].bold, paint: solid(heading), color: readableOn(heading, [ground, look.ink]), enter: "rise", delay });
  const band = picture("band", 0, 0, SHEET_WIDTH, { enter: "none" });
  const scene = picture("scene", -60, height - Math.round(1200 * ratioOf(`${kit}-scene`)), 1200, { enter: "rise" });
  /** A frame of this height around the middle of x; without a photo it still holds something. */
  const frame = (x: number, y: number, tall: number, delay: number, widest = SHEET_WIDTH): DesignElement[] => {
    const outer = framed(kit, 0, 0, 100);
    const w = Math.min(tall / outer.frame.h, widest / outer.frame.w) * 100;
    const measured = framed(kit, 0, 0, w);
    const at = framed(kit, x - measured.frame.w / 2 - measured.frame.x, y + (tall - measured.frame.h) / 2 - measured.frame.y, w);
    const { shape, ...box } = at.photo;
    const group = newId();
    const middle = { w: w * 0.8, h: w * 0.8 * ratioOf(`${kit}-divider`) };
    return [
      newShape({ ...box, shape, paint: isPaper ? look.background : look.panel, group, enter: "fade", delay }),
      newDecor({ name: `${kit}-divider`, x: box.x + w * 0.1, y: box.y + (box.h - middle.h) / 2, ...middle, group, enter: "fade", delay }),
      newPhoto({ ...box, shape, asset: null, group, enter: "fade", delay }),
      newDecor({ name: `${kit}-frame`, ...at.frame, group, enter: "fade", delay }),
    ];
  };

  const elements = (): DesignElement[] => {
    switch (section) {
      case "cover": {
        const isNamed = words.people !== "" && words.title.includes(words.people);
        const isInArch = NO_PHOTO.includes(sample);
        const [x, w] = isInArch ? [270, 540] : [120, 840];
        const greeting = text(x, w, 130, 46, `${words.dear} ${GUEST_TOKEN}`.trim(), { noGuest: words.you, enter: "fade", delay: 0.9, leading: 1.2 });
        const names = [
          ...(isNamed ? [] : [text(x, w, 70, 50, words.title, { enter: "fade", delay: 0.6, leading: 1.2 })]),
          isNamed ? title(x, w, isInArch ? 420 : 290, 150, words.title, { enter: "letters", delay: 0.7 }) : people(x, w, isInArch ? 420 : 290, isInArch ? 3 : NAME_LINES),
          text(x, w, 70, 50, DATE_TOKEN, { enter: "fade", delay: 1.2, leading: 1.2 }),
        ];
        const open: Row = { height: 108, make: (y) => button("open", 290, y, 500, 1.5) };
        if (!isInArch) return [scene, band, ...frame(540, 80, 840, 0.1), ...stack(940, 1650, 30, [...names, greeting, open])];
        // The arch is open to the ground, so it gets a sheet of paper in the color of the page.
        return [scene, band, ...frame(540, 90, 1330, 0.1).filter(({ type }) => type === "decor").slice(1).map((element) => ({ ...element, group: null })), ...stack(420, 1250, 44, [divider(300, 0.4), ...names]), ...stack(1430, 1650, 26, [greeting, open])];
      }
      case "opening":
        return [band, ...stack(130, 1000, 60, [divider(460), text(110, 860, 640, 62, words.opening.slice(0, MAX_TEXT) || words.title, { enter: "rise", delay: 0.4 })])];
      case "people": {
        if (words.about !== "couple") return [...frame(540, 70, 820, 0), ...stack(900, 1290, 30, [title(110, 860, 200, 100, PERSON_TOKENS[0].name, { enter: "fade", delay: 0.4 }), text(110, 860, 150, 42, PERSON_TOKENS[0].parents, { enter: "fade", delay: 0.6 })])];
        const column = (index: 0 | 1, x: number, delay: number) => [
          ...frame(x + 220, 200, 680, delay, 520),
          // Both start on the same line, however long the names are.
          ...stack(900, 1060, 0, [title(x, 440, 160, 84, PERSON_TOKENS[index].name, { enter: "fade", delay: delay + 0.3 })]),
          ...[text(x, 440, 200, 40, PERSON_TOKENS[index].parents, { enter: "fade", delay: delay + 0.5 }).make(1080)].flat(),
        ];
        return [picture("divider", 320, 70, 440, { enter: "zoom" }), ...column(0, 60, 0.1), ...column(1, 580, 0.4)];
      }
      case "event":
        return [band, ...stack(130, 1290, 44, [
          divider(400),
          text(110, 860, 80, 54, EVENT_TOKEN, { enter: "fade", delay: 0.1, leading: 1.2 }),
          title(90, 900, 260, 130, DATE_TOKEN, { enter: "rise", delay: 0.2 }),
          text(110, 860, 80, 56, TIME_TOKEN, { enter: "fade", delay: 0.4, leading: 1.2 }),
          text(110, 860, 140, 60, PLACE_TOKEN, { enter: "fade", delay: 0.5, leading: 1.25 }),
          text(110, 860, 120, 38, ADDRESS_TOKEN, { enter: "fade", delay: 0.6, leading: 1.3 }),
          { height: 190, make: (y) => newCountdown({ x: 110, y, w: 860, h: 190, size: 84, font: fonts.body, bold: DESIGN_FONTS[fonts.body].bold, paint: look.background, color: readableOn(firstOf(look.background), [look.panel.type === "solid" ? look.panel.color : look.ink, look.heading, look.ink]), round: 30, enter: "zoom", delay: 0.6 }) },
          { height: 108, make: (y) => [button("map", 110, y, 415, 0.8), button("calendar", 555, y, 415, 0.9)] },
        ])];
      case "gallery":
        return [
          picture("divider", 310, 50, 460, { enter: "zoom" }),
          newPhoto({ x: 70, y: 200, w: 610, h: 720, asset: null, shape: "rounded", rotate: -3, enter: "left", delay: 0.2 }),
          newPhoto({ x: 470, y: 760, w: 540, h: 520, asset: null, shape: "rounded", rotate: 3, enter: "right", delay: 0.5 }),
        ];
      case "closing":
        return [scene, ...stack(90, 1060, 48, [
          divider(460),
          text(110, 860, 440, 56, words.closing.slice(0, MAX_TEXT) || words.title, { enter: "rise", delay: 0.2 }),
          title(100, 880, 230, 120, PEOPLE_TOKEN, { enter: "fade", delay: 0.5 }),
          { height: 108, make: (y) => button(words.does, 250, y, 580, 0.8) },
        ])];
    }
  };
  return { version: 1, size, background, weather: section === "cover" ? (look.weather ?? "none") : "none", elements: elements() };
}

/** What a new invitation starts with. A page about its host says who that is on the first sheet already. */
export const sectionsFor = (about: SectionWords["about"]): readonly Section[] => (about === "host" ? SECTIONS.filter((section) => section !== "people") : SECTIONS);
export function longDesign(sample: Sample, words: SectionWords): [Design, ...Design[]] {
  const [first = "cover", ...rest] = sectionsFor(words.about);
  return [sectionDesign(first, sample, words), ...rest.map((section) => sectionDesign(section, sample, words))];
}
