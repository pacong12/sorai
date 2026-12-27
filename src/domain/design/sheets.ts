import { copiesOf, resizeSheet, showOnly, withoutEmpty } from "./edit";
import { assetsIn, type CardDesign, type Design, MAX_SHEETS, newId, type Sheet } from "./model";

/** A card is one or more sheets of the same size. Everything that changes a single sheet works on a `Design`. */
export const sheetAt = ({ size, sheets }: CardDesign, at: number): Design | undefined => {
  const sheet = sheets[at];
  return sheet && designOf(sheet, size);
};
const designOf = ({ background, weather, elements }: Sheet, size: CardDesign["size"]): Design => ({ version: 1, size, background, weather, elements });
const sheetOfDesign = (id: string, { background, weather, elements }: Design): Sheet => ({ id, background, weather, elements });

export const cardOf = (...designs: readonly [Design, ...Design[]]): CardDesign => ({ version: 2, size: designs[0].size, sheets: designs.map((design) => sheetOfDesign(newId(), design)) });

/** Puts a changed sheet back. A new size is one for the whole card. */
export function withSheet(card: CardDesign, at: number, design: Design): CardDesign {
  const { size } = design;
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
  return from ? insert(card, after + 1, { id: newId(), background: from.background, weather: "none", elements: [] }) : null;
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

export const photosOn = ({ sheets }: CardDesign): string[] => [...new Set(sheets.flatMap(assetsIn))];
export const elementsOn = ({ sheets }: CardDesign) => sheets.flatMap(({ elements }) => elements);

/** The sheets a guest gets, without what is empty or not paid for. A sheet with nothing left on it is left out, unless that is all there is. */
export function sheetsShown(card: CardDesign, paid?: ReadonlySet<string>): CardDesign {
  const sheets = card.sheets.map((sheet) => {
    const design = withoutEmpty(designOf(sheet, card.size));
    return sheetOfDesign(sheet.id, paid ? showOnly(design, paid) : design);
  });
  const filled = sheets.filter(({ elements }) => elements.length > 0);
  return { ...card, sheets: filled.length > 0 ? filled : sheets.slice(0, 1) };
}
