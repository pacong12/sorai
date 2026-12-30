import { copiesOf, resizeSheet, showOnly, withoutEmpty } from "./edit";
import { assetsIn, type CardDesign, type Design, type Flow, hasOwnSizes, MAX_SHEETS, newId, type Opening, OPENINGS, type Sheet, sizeOf } from "./model";

/** A card is one or more sheets, of the same size unless they lie below each other. Everything that changes a single sheet works on a `Design`. */
export const sheetAt = (card: CardDesign, at: number): Design | undefined => {
  const sheet = card.sheets[at];
  return sheet && designOf(sheet, sizeOf(card, sheet));
};
const designOf = ({ background, weather, elements }: Sheet, size: CardDesign["size"]): Design => ({ version: 1, size, background, weather, elements });
const sheetOfDesign = (id: string, { background, weather, elements }: Design): Sheet => ({ id, background, weather, elements });

export const cardOf = (...designs: readonly [Design, ...Design[]]): CardDesign => ({ version: 2, size: designs[0].size, flow: "swipe", sheets: designs.map((design) => sheetOfDesign(newId(), design)) });

/** T-128: one long page, where every sheet keeps the size it was drawn on. */
export const longCardOf = (...designs: readonly [Design, ...Design[]]): CardDesign => ({ ...cardOf(...designs), flow: "scroll", sheets: designs.map((design) => ({ ...sheetOfDesign(newId(), design), size: design.size })) });

/** Going sideways or turned as in a book, all sheets are as tall as the first one. */
export function withFlow(card: CardDesign, flow: Flow): CardDesign {
  if (flow === card.flow) return card;
  if (hasOwnSizes({ flow }) || !hasOwnSizes(card)) return { ...card, flow };
  const [first] = card.sheets;
  const size = first ? sizeOf(card, first) : card.size;
  return { ...card, flow, size, sheets: card.sheets.map((sheet) => sheetOfDesign(sheet.id, resizeSheet(designOf(sheet, sizeOf(card, sheet)), size))) };
}

/** T-130: the birthday cake is for the one whose birthday it is, so only their card has it. */
export const openingsFor = (occasion: string): readonly Opening[] => OPENINGS.filter((opening) => opening !== "cake" || occasion === "birthday_card");
export const openingOf = ({ opening }: Pick<CardDesign, "opening">, occasion: string): Opening | undefined => openingsFor(occasion).find((each) => each === opening);
export function withOpening({ opening: _, ...card }: CardDesign, opening: Opening | null): CardDesign {
  return opening ? { ...card, opening } : card;
}
/** Whether the button that opens the page has something to open. After an envelope or a cake, a long page lies open already. */
export const hasOpener = (card: CardDesign, occasion: string): boolean => (card.flow === "fold" ? card.sheets.length > 1 : card.flow === "scroll" && !openingOf(card, occasion));

/** A whole invitation in place of this card, which is read and opened the same way. */
export const inPlaceOf = (card: CardDesign, designs: readonly [Design, ...Design[]]): CardDesign => withOpening(withFlow(withPhotosOf(longCardOf(...designs), card), card.flow), card.opening ?? null);

/** Puts a changed sheet back. A new size is one for the whole card, except where sheets lie below each other. */
export function withSheet(card: CardDesign, at: number, design: Design): CardDesign {
  const { size } = design;
  if (hasOwnSizes(card)) return { ...card, sheets: card.sheets.map((sheet, index) => (index === at ? { ...sheetOfDesign(sheet.id, design), size } : sheet)) };
  return {
    ...card,
    size,
    sheets: card.sheets.map((sheet, index) => (index === at ? sheetOfDesign(sheet.id, design) : size === card.size ? sheet : sheetOfDesign(sheet.id, resizeSheet(designOf(sheet, card.size), size)))),
  };
}

/** What changing the row of sheets answers: the card and the sheet to look at. null = nothing can change. */
export type Turned = { card: CardDesign; at: number } | null;

function insert(card: CardDesign, at: number, sheet: Sheet): Turned {
  if (card.sheets.length >= MAX_SHEETS) return null;
  return { card: { ...card, sheets: card.sheets.toSpliced(at, 0, sheet) }, at };
}
/** An empty one after this, on the same background. */
export function addSheet(card: CardDesign, after: number): Turned {
  const from = card.sheets[after];
  return from ? insert(card, after + 1, { id: newId(), background: from.background, weather: "none", elements: [], ...(from.size && { size: from.size }) }) : null;
}
export function copySheet(card: CardDesign, at: number): Turned {
  const from = card.sheets[at];
  if (!from) return null;
  // What is locked stays locked: the copy is a sheet of its own, not something to move out of the way.
  const elements = copiesOf(from.elements, 0).map((element, index) => ({ ...element, locked: from.elements[index]?.locked ?? false }));
  return insert(card, at + 1, { ...from, id: newId(), elements });
}
/** The last one cannot go. */
export function removeSheet(card: CardDesign, at: number): Turned {
  if (card.sheets.length < 2 || !card.sheets[at]) return null;
  return { card: { ...card, sheets: card.sheets.toSpliced(at, 1) }, at: Math.min(at, card.sheets.length - 2) };
}
export function moveSheet(card: CardDesign, from: number, to: number): Turned {
  const sheet = card.sheets[from];
  if (!sheet || !card.sheets[to] || from === to) return null;
  return { card: { ...card, sheets: card.sheets.toSpliced(from, 1).toSpliced(to, 0, sheet) }, at: to };
}

/** T-128: a new section goes after this sheet, or on it while there is nothing there. */
export function addSection(card: CardDesign, at: number, design: Design): Turned {
  const from = card.sheets[at];
  if (!from) return null;
  const fitting = hasOwnSizes(card) ? design : resizeSheet(design, card.size);
  const sheet = { ...sheetOfDesign(newId(), { ...fitting, elements: copiesOf(fitting.elements, 0) }), ...(hasOwnSizes(card) && { size: design.size }) };
  return from.elements.length === 0 ? { card: { ...card, sheets: card.sheets.with(at, sheet) }, at } : insert(card, at + 1, sheet);
}
/** The photos of one card in the frames of another, in the same order. */
export function withPhotosOf(card: CardDesign, from: CardDesign): CardDesign {
  const waiting = elementsOn(from).flatMap((element) => (element.type === "photo" && element.asset ? [element] : []));
  return { ...card, sheets: card.sheets.map((sheet) => ({ ...sheet, elements: sheet.elements.map((element) => {
    const photo = element.type === "photo" && !element.asset ? waiting.shift() : undefined;
    return photo ? { ...element, asset: photo.asset, alt: photo.alt } : element;
  }) })) };
}

export const photosOn = ({ sheets }: CardDesign): string[] => [...new Set(sheets.flatMap(assetsIn))];
export const elementsOn = ({ sheets }: CardDesign) => sheets.flatMap(({ elements }) => elements);

/** The sheets a guest gets, without what is empty or not paid for. A sheet with nothing left on it is left out, unless that is all there is. */
export function sheetsShown(card: CardDesign, paid?: ReadonlySet<string>): CardDesign {
  const sheets = card.sheets.map((sheet) => {
    const design = withoutEmpty(designOf(sheet, card.size));
    return { ...sheet, elements: (paid ? showOnly(design, paid) : design).elements };
  });
  // A section that only waits for photos would be ornaments with nothing to read.
  const isWaiting = ({ elements }: Sheet, index: number) => card.flow !== "swipe" && card.sheets[index]?.elements.some(({ type }) => type === "photo") && !elements.some((element) => element.type === "photo" || "font" in element);
  const filled = sheets.filter((sheet, index) => sheet.elements.length > 0 && !isWaiting(sheet, index));
  return { ...card, sheets: filled.length > 0 ? filled : sheets.slice(0, 1) };
}
