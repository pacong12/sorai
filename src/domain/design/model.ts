import { z } from "zod";
import { DECOR_NAMES } from "./decor";
import { DESIGN_FONT_CODES } from "./fonts";
import { SAMPLES } from "./sample-names";

/** Everything on a canvas is measured on a sheet this wide; the page scales it to the screen. */
export const SHEET_WIDTH = 1080;
export const SHEET_HEIGHTS = { tall: 1920, portrait: 1350, square: 1080 } as const;
export type SheetSize = keyof typeof SHEET_HEIGHTS;
export const SHEET_SIZES = Object.keys(SHEET_HEIGHTS) as [SheetSize, ...SheetSize[]];

/** On one sheet. */
export const MAX_ELEMENTS = 80;
export const MAX_SHEETS = 10;
export const MAX_TEXT = 600;
/** The smallest side of anything, so it can still be taken hold of. */
/** As small as dragging makes something. */
export const MIN_SIDE = 12;
/** As thin as something may be: a stem, a string, a line. */
export const THINNEST = 1;
export const FONT_SIZE = { min: 16, max: 400 } as const;

/** What a shape is, and what a photo can be cut into. Drawn as masks in src/design.css. */
export const SHAPES = ["rect", "rounded", "circle", "heart", "arch", "star", "flower", "hexagon", "blob", "ticket", "leaf", "wave", "triangle"] as const;
export type Shape = (typeof SHAPES)[number];

export const ENTRANCES = ["none", "fade", "rise", "left", "right", "zoom", "letters"] as const;
export type Entrance = (typeof ENTRANCES)[number];
export const LOOPS = ["none", "float", "sway", "pulse"] as const;
export type Loop = (typeof LOOPS)[number];
export const MOTION_TIME = { maxDelay: 10, minDuration: 0.3, maxDuration: 4 } as const;

/** What the letters are filled with or edged by. */
export const TEXT_EFFECTS = ["none", "outline", "gradient", "gold"] as const;
export const PHOTO_FILTERS = ["none", "mono", "warm", "soft", "vivid"] as const;
/** Fill the frame and lose the edges, or stay whole with a color around it. */
export const PHOTO_FITS = ["fill", "whole"] as const;
/** What falls or bursts behind everything on the card. */
export const WEATHERS = ["none", "snow", "petals", "confetti", "fireworks"] as const;
export type Weather = (typeof WEATHERS)[number];
/** Numbers in one doodle, two for each point. */
export const MAX_INK = 2400;

/** Written inside a text; the guest reads the real name. */
export const GUEST_TOKEN = "{{guest}}";
export const SENDER_TOKEN = "{{sender}}";
/** T-112, invitations only: filled from what the page already says, so the drawing is never behind. */
export const PEOPLE_TOKEN = "{{people}}";
export const DATE_TOKEN = "{{date}}";
export const TIME_TOKEN = "{{time}}";
export const PLACE_TOKEN = "{{place}}";
/** What the event is called, and the street. */
export const EVENT_TOKEN = "{{event}}";
export const ADDRESS_TOKEN = "{{address}}";
/** T-128: the first and the second it is about, each with their parents. */
export const PERSON_TOKENS = [{ name: "{{name1}}", parents: "{{parents1}}" }, { name: "{{name2}}", parents: "{{parents2}}" }] as const;

/** Where a button takes the guest. "open" shows what follows the first sheet of a card that is scrolled. */
export const BUTTON_ACTIONS = ["rsvp", "map", "calendar", "gifts", "wishes", "open"] as const;
export type ButtonAction = (typeof BUTTON_ACTIONS)[number];
export const MAX_BUTTON_TEXT = 40;

const COLOR = /^#[0-9a-f]{6}$/;
export const isColor = (value: string) => COLOR.test(value);
const color = z.string().regex(COLOR);
/** One decimal is finer than any screen, and keeps a saved design small. */
const measure = (min: number, max: number) => z.number().min(min).max(max).transform((value) => Math.round(value * 10) / 10);

export const paintSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("solid"), color }),
  z.strictObject({ type: z.literal("gradient"), from: color, to: color, angle: z.number().int().min(0).max(360) }),
]);
export type Paint = z.infer<typeof paintSchema>;

/** The id ends up in a style sheet, so it is letters and digits only. */
export const ELEMENT_ID = /^[a-z0-9]{6,12}$/;
const FAR = 4000;
const base = {
  id: z.string().regex(ELEMENT_ID),
  x: measure(-FAR, FAR),
  y: measure(-FAR, FAR),
  w: measure(THINNEST, FAR),
  h: measure(THINNEST, FAR),
  rotate: measure(-360, 360),
  opacity: measure(0.1, 1),
  locked: z.boolean(),
  /** What the owner calls it in the list of layers. */
  label: z.string().max(40).optional(),
  group: z.string().regex(ELEMENT_ID).nullable(),
  enter: z.enum(ENTRANCES),
  loop: z.enum(LOOPS),
  delay: measure(0, MOTION_TIME.maxDelay),
  duration: measure(MOTION_TIME.minDuration, MOTION_TIME.maxDuration),
};

const textSchema = z.strictObject({
  ...base,
  type: z.literal("text"),
  text: z.string().max(MAX_TEXT),
  /** Stands in when the link carries no guest name. */
  noGuest: z.string().max(60),
  font: z.enum(DESIGN_FONT_CODES),
  size: measure(FONT_SIZE.min, FONT_SIZE.max),
  color,
  bold: z.boolean(),
  italic: z.boolean(),
  align: z.enum(["start", "center", "end"]),
  /** Hundredths of the letter size. */
  spacing: z.number().int().min(-10).max(60),
  leading: measure(0.8, 2.5),
  /** A long guest name makes the letters smaller, so the text takes no more lines than it was drawn with. */
  fit: z.boolean(),
  /** Names of any length get this many lines, and stand in the middle of them. */
  lines: z.number().int().min(1).max(4).optional(),
  shadow: z.boolean(),
  /** Degrees of the arc the text follows: up in the middle, or down when negative. 0 is straight. */
  curve: z.number().int().min(-180).max(180).default(0),
  effect: z.enum(TEXT_EFFECTS).default("none"),
  /** Of the edge, or where the gradient ends. */
  color2: color.default("#ffd978"),
});

const photoSchema = z.strictObject({
  ...base,
  type: z.literal("photo"),
  /** null = an empty frame, which waits for a photo and which guests do not see. */
  asset: z.uuid().nullable(),
  shape: z.enum(SHAPES),
  /** What stays in view: how far in, and which part, in percent. */
  zoom: measure(1, 4),
  focusX: measure(0, 100),
  focusY: measure(0, 100),
  alt: z.string().max(120),
  fit: z.enum(PHOTO_FITS).default("fill"),
  /** What a whole photo leaves of the frame. */
  ground: color.default("#ffffff"),
  filter: z.enum(PHOTO_FILTERS).default("none"),
  /** Brightness in percent. */
  light: z.number().int().min(50).max(150).default(100),
});

const shapeSchema = z.strictObject({ ...base, type: z.literal("shape"), shape: z.enum(SHAPES), paint: paintSchema });
const decorSchema = z.strictObject({ ...base, type: z.literal("decor"), name: z.enum(DECOR_NAMES), flip: z.boolean() });
/** Drawn by hand: each stroke is x, y, x, y… on a paper of vw by vh. */
const drawSchema = z.strictObject({
  ...base,
  type: z.literal("draw"),
  strokes: z.array(z.array(z.number().int().min(0).max(FAR)).min(2)).min(1).max(200).refine((strokes) => strokes.reduce((sum, { length }) => sum + length, 0) <= MAX_INK && strokes.every(({ length }) => length % 2 === 0)),
  vw: measure(1, FAR),
  vh: measure(1, FAR),
  color,
  line: measure(1, 80),
});

const lettered = { font: z.enum(DESIGN_FONT_CODES), size: measure(FONT_SIZE.min, FONT_SIZE.max), color, bold: z.boolean() };
const buttonSchema = z.strictObject({
  ...base,
  ...lettered,
  type: z.literal("button"),
  does: z.enum(BUTTON_ACTIONS),
  text: z.string().max(MAX_BUTTON_TEXT),
  paint: paintSchema,
  /** From square corners to a pill, in percent. */
  round: z.number().int().min(0).max(100),
});
/** Counts down to the first event of the page. */
const countdownSchema = z.strictObject({
  ...base,
  ...lettered,
  type: z.literal("countdown"),
  /** Behind each number; null = nothing. */
  paint: paintSchema.nullable(),
  round: z.number().int().min(0).max(100),
});

export const elementSchema = z.discriminatedUnion("type", [textSchema, photoSchema, shapeSchema, decorSchema, drawSchema, buttonSchema, countdownSchema]);
export type DesignElement = z.infer<typeof elementSchema>;
export type TextElement = z.infer<typeof textSchema>;
export type PhotoElement = z.infer<typeof photoSchema>;
export type ShapeElement = z.infer<typeof shapeSchema>;
export type DecorElement = z.infer<typeof decorSchema>;
export type DrawElement = z.infer<typeof drawSchema>;
export type ButtonElement = z.infer<typeof buttonSchema>;
export type CountdownElement = z.infer<typeof countdownSchema>;

const areUnique = (all: readonly { id: string }[]) => new Set(all.map(({ id }) => id)).size === all.length;
const onSheet = {
  background: paintSchema,
  weather: z.enum(WEATHERS).default("none"),
  /** The last one lies on top. */
  elements: z.array(elementSchema).max(MAX_ELEMENTS).refine(areUnique),
};
/** One sheet by itself, which is what the editor works on and the samples are. */
export const designSchema = z.strictObject({ version: z.literal(1), size: z.enum(SHEET_SIZES), ...onSheet });
export type Design = z.infer<typeof designSchema>;

/** T-128, T-130: how a guest goes from sheet to sheet: sideways one by one, down one long page, turning them as in a book, or by opening a folded card. */
export const FLOWS = ["swipe", "scroll", "book", "fold"] as const;
export type Flow = (typeof FLOWS)[number];
/** T-130: what a guest opens before the drawing itself. */
export const OPENINGS = ["envelope", "cake"] as const;
export type Opening = (typeof OPENINGS)[number];
/** Below each other, sheets need not be equally tall. */
export const hasOwnSizes = ({ flow }: { flow: Flow }) => flow === "scroll" || flow === "fold";

const sheetSchema = z.strictObject({ id: z.string().regex(ELEMENT_ID), ...onSheet, /** Only where sheets lie below each other, each with a height of its own. */ size: z.enum(SHEET_SIZES).optional() });
export type Sheet = z.infer<typeof sheetSchema>;
/** What is saved: the sheets a guest goes through, all of one size unless they lie below each other. Ids are unique on the whole card, since a guest page holds every sheet. */
export const cardSchema = z.strictObject({
  version: z.literal(2),
  size: z.enum(SHEET_SIZES),
  flow: z.enum(FLOWS).default("swipe"),
  opening: z.enum(OPENINGS).optional(),
  /** The sample it follows, so a section that is added later looks the same. */
  look: z.enum(SAMPLES).optional(),
  sheets: z
    .array(sheetSchema)
    .min(1)
    .max(MAX_SHEETS)
    .refine((sheets) => areUnique(sheets) && areUnique(sheets.flatMap(({ elements }) => elements))),
});
export type CardDesign = z.infer<typeof cardSchema>;

/** The size of one sheet of a card. */
export const sizeOf = (card: Pick<CardDesign, "size" | "flow">, sheet: Pick<Sheet, "size">): SheetSize => (hasOwnSizes(card) ? sheet.size : undefined) ?? card.size;
export const sheetOf = (design: Pick<Design, "size">) => ({ width: SHEET_WIDTH, height: SHEET_HEIGHTS[design.size] });

export const newId = (): string => crypto.randomUUID().replaceAll("-", "").slice(0, 10);

const STILL = { rotate: 0, opacity: 1, locked: false, group: null, enter: "fade", loop: "none", delay: 0, duration: 0.8 } as const;

type Placed<T> = Partial<T> & { x: number; y: number; w: number; h: number };

export const newText = (at: Placed<TextElement> & { text: string }): TextElement => ({
  ...STILL, id: newId(), type: "text", noGuest: "", font: "classic", size: 64, color: "#2b2540", bold: false, italic: false, align: "center", spacing: 0, leading: 1.2, fit: true, shadow: false, curve: 0, effect: "none", color2: "#ffd978", ...at,
});
export const newPhoto = (at: Placed<PhotoElement> & { asset: string | null }): PhotoElement => ({ ...STILL, id: newId(), type: "photo", shape: "rounded", zoom: 1, focusX: 50, focusY: 50, alt: "", fit: "fill", ground: "#ffffff", filter: "none", light: 100, ...at });
export const newShape = (at: Placed<ShapeElement> & { shape: Shape }): ShapeElement => ({ ...STILL, id: newId(), type: "shape", paint: { type: "solid", color: "#e9527c" }, ...at });
export const newDecor = (at: Placed<DecorElement> & Pick<DecorElement, "name">): DecorElement => ({ ...STILL, id: newId(), type: "decor", flip: false, ...at });
export const newDraw = (at: Placed<DrawElement> & Pick<DrawElement, "strokes" | "vw" | "vh">): DrawElement => ({ ...STILL, id: newId(), type: "draw", color: "#2b2540", line: 10, ...at });

export const newButton = (at: Placed<ButtonElement> & Pick<ButtonElement, "does" | "text">): ButtonElement => ({ ...STILL, id: newId(), type: "button", font: "clean", size: 40, color: "#ffffff", bold: true, paint: { type: "solid", color: "#2b2540" }, round: 100, ...at });
export const newCountdown = (at: Placed<CountdownElement>): CountdownElement => ({ ...STILL, id: newId(), type: "countdown", font: "clean", size: 88, color: "#2b2540", bold: true, paint: { type: "solid", color: "#ffffff" }, round: 40, ...at });

/** The fonts these need. */
export const fontsIn = (elements: readonly DesignElement[]) => [...new Set(elements.flatMap((element) => ("font" in element ? [element.font] : [])))];

export const assetsIn = (design: Pick<Design, "elements">): string[] => [...new Set(design.elements.flatMap((element) => (element.type === "photo" && element.asset ? [element.asset] : [])))];

/** What the page says about its first event, in its own language. */
export type EventFacts = {
  date: string;
  time: string;
  place: string;
  title: string;
  address: string;
  /** null = the time cannot be read. */
  startsAt: string | null;
  /** Days, hours, minutes and seconds. */
  units: readonly string[];
};
export type Names = {
  guest: string | null;
  sender: string;
  /** Who the invitation is about. */
  people?: string;
  /** The same one by one, by their full names. */
  persons?: readonly { name: string; parents: string }[];
  /** null = there is no event yet, or none this guest may see. */
  event?: EventFacts | null | undefined;
};

/** The text as this guest reads it. */
export function fillText({ text, noGuest }: Pick<TextElement, "text" | "noGuest">, { guest, sender, people = "", persons = [], event }: Names): string {
  const filled: Record<string, string> = { [GUEST_TOKEN]: guest ?? noGuest, [SENDER_TOKEN]: sender, [PEOPLE_TOKEN]: people, [DATE_TOKEN]: event?.date ?? "", [TIME_TOKEN]: event?.time ?? "", [PLACE_TOKEN]: event?.place ?? "", [EVENT_TOKEN]: event?.title ?? "", [ADDRESS_TOKEN]: event?.address ?? "" };
  for (const [index, token] of PERSON_TOKENS.entries()) Object.assign(filled, { [token.name]: persons[index]?.name ?? "", [token.parents]: persons[index]?.parents ?? "" });
  // In one go, so a name that looks like a token stays what it is.
  return text.replace(/\{\{(?:guest|sender|people|date|time|place|event|address|name[12]|parents[12])\}\}/g, (token) => filled[token] ?? token);
}

/** The letters a guest reads there, whatever it is; null = it has none. */
export function wordsOf(element: DesignElement, names: Names): string | null {
  if (element.type === "text") return fillText(element, names);
  if (element.type === "button") return element.text;
  return element.type === "countdown" ? `0123456789${names.event?.units.join("") ?? ""}` : null;
}
