import { type Box, outline } from "./geometry";
import { ADDRESS_TOKEN, assetsIn, DATE_TOKEN, type Design, type DesignElement, EVENT_TOKEN, GUEST_TOKEN, MAX_ELEMENTS, newId, PEOPLE_TOKEN, PERSON_TOKENS, PLACE_TOKEN, SENDER_TOKEN, TIME_TOKEN, SHEET_HEIGHTS, type SheetSize, SHEET_WIDTH } from "./model";
import { isFrame } from "./ornaments";

/** What the editor's buttons, keys and pointer do to a design. Each answers a new design. */
type Ids = ReadonlySet<string>;

export const patchElements = (design: Design, ids: Ids, patch: (element: DesignElement) => DesignElement): Design => ({ ...design, elements: design.elements.map((element) => (ids.has(element.id) ? patch(element) : element)) });

/** Things that were grouped are picked together. */
export function withGroups(design: Design, ids: Iterable<string>): Set<string> {
  const picked = new Set(ids);
  const groups = new Set(design.elements.flatMap(({ id, group }) => (group && picked.has(id) ? [group] : [])));
  return new Set(design.elements.flatMap(({ id, group }) => (picked.has(id) || (group && groups.has(group)) ? [id] : [])));
}

/** A photo in a drawn frame can be picked by itself, to change it; where it goes, the frame goes. */
export function withFrame(design: Design, ids: Ids): Ids {
  const photo = ids.size === 1 && design.elements.find(({ id, type, group }) => type === "photo" && group !== null && ids.has(id));
  const isFramed = photo && design.elements.some((element) => element.type === "decor" && element.group === photo.group && isFrame(element.name));
  return isFramed ? withGroups(design, ids) : ids;
}

/** Copies with ids and groups of their own, a little lower so they can be seen. */
export function copiesOf(elements: readonly DesignElement[], shift: number): DesignElement[] {
  const groups = new Map<string, string>();
  const groupFor = (group: string) => {
    const known = groups.get(group) ?? newId();
    groups.set(group, known);
    return known;
  };
  return elements.map((element) => ({ ...element, id: newId(), x: element.x + shift, y: element.y + shift, locked: false, group: element.group && groupFor(element.group) }));
}

/** null = there is no room for that many more. */
export const addElements = (design: Design, elements: readonly DesignElement[]): Design | null => (design.elements.length + elements.length > MAX_ELEMENTS ? null : { ...design, elements: [...design.elements, ...elements] });
export const removeElements = (design: Design, ids: Ids): Design => ({ ...design, elements: design.elements.filter(({ id }) => !ids.has(id)) });

export type Move = "front" | "forward" | "backward" | "back";

/** The last element lies on top; what is moved keeps its own order. */
export function reorder(design: Design, ids: Ids, move: Move): Design {
  const moving = design.elements.filter(({ id }) => ids.has(id));
  const rest = design.elements.filter(({ id }) => !ids.has(id));
  if (moving.length === 0) return design;
  const below = design.elements.findIndex(({ id }) => ids.has(id));
  const top = design.elements.findLastIndex(({ id }) => ids.has(id));
  const restBelow = design.elements.slice(0, top).filter(({ id }) => !ids.has(id)).length;
  const at = { front: rest.length, back: 0, forward: Math.min(rest.length, restBelow + 1), backward: Math.max(0, below - 1) }[move];
  return { ...design, elements: [...rest.slice(0, at), ...moving, ...rest.slice(at)] };
}

/** One group for all of them; if they already are one, it falls apart. */
export function toggleGroup(design: Design, ids: Ids): Design {
  const picked = design.elements.filter(({ id }) => ids.has(id));
  const [first] = picked;
  if (!first || picked.length < 2) return design;
  const isGroup = first.group !== null && picked.every(({ group }) => group === first.group);
  const group = isGroup ? null : newId();
  return patchElements(design, ids, (element) => ({ ...element, group }));
}

/** The design as guests see it while some of its pictures are not paid for. */
export const showOnly = (design: Design, assets: ReadonlySet<string>): Design => ({ ...design, elements: design.elements.filter((element) => element.type !== "photo" || (element.asset !== null && assets.has(element.asset))) });
/** An empty frame is for the owner only. */
export const withoutEmpty = (design: Design): Design => showOnly(design, new Set(assetsIn(design)));

/** What was in the middle of the sheet stays in the middle. */
export function resizeSheet(design: Design, size: SheetSize): Design {
  const shift = (SHEET_HEIGHTS[size] - SHEET_HEIGHTS[design.size]) / 2;
  /** A border across the sheet stays at its edge: halfway up it would look like a mistake. */
  const edge = ({ type, rotate, x, y, w, h }: DesignElement) => (type !== "decor" || rotate !== 0 || x > 0 || x + w < SHEET_WIDTH ? 1 : y <= 0 ? 0 : y + h >= SHEET_HEIGHTS[design.size] ? 2 : 1);
  return { ...design, size, elements: design.elements.map((element) => ({ ...element, y: element.y + shift * edge(element) })) };
}

/** Everything that lies wholly inside a box drawn on the sheet. */
export function inside(design: Design, box: Box): string[] {
  return design.elements.flatMap((element) => {
    const { x, y, w, h } = outline(element);
    return !element.locked && x >= box.x && y >= box.y && x + w <= box.x + box.w && y + h <= box.y + box.h ? [element.id] : [];
  });
}

/** The owner reads "[Guest name]" where the design holds a token. */
const TOKENS = { guest: GUEST_TOKEN, sender: SENDER_TOKEN, people: PEOPLE_TOKEN, date: DATE_TOKEN, time: TIME_TOKEN, place: PLACE_TOKEN, event: EVENT_TOKEN, address: ADDRESS_TOKEN, name1: PERSON_TOKENS[0].name, parents1: PERSON_TOKENS[0].parents, name2: PERSON_TOKENS[1].name, parents2: PERSON_TOKENS[1].parents };
export type TokenNames = Record<keyof typeof TOKENS, string>;
const tokenPairs = (names: TokenNames) => (Object.keys(TOKENS) as (keyof typeof TOKENS)[]).map((key) => [TOKENS[key], `[${names[key]}]`] as const);
export const showTokens = (text: string, names: TokenNames): string => tokenPairs(names).reduce((shown, [token, name]) => shown.replaceAll(token, () => name), text);
export const readTokens = (text: string, names: TokenNames): string => tokenPairs(names).reduce((read, [token, name]) => read.replaceAll(name, () => token), text);

/** The dragged layer takes the place of another. */
export function moveLayer(design: Design, id: string, onto: string): Design {
  const at = design.elements.findIndex((element) => element.id === onto);
  const moving = design.elements.find((element) => element.id === id);
  if (!moving || at < 0 || id === onto) return design;
  const rest = design.elements.filter((element) => element.id !== id);
  return { ...design, elements: [...rest.slice(0, at), moving, ...rest.slice(at)] };
}

/** Another picture in the same frame. Which part of the old one was in view says nothing about the new one. */
export const withPhoto = (design: Design, id: string, asset: string): Design => patchElements(design, new Set([id]), (element) => (element.type === "photo" ? { ...element, asset, zoom: 1, focusX: 50, focusY: 50, alt: "" } : element));

/** The frame takes the proportions of its photo, as large as before and around the same middle, so nothing is cut off. */
export function frameLike<T extends DesignElement>(element: T, { width, height }: { width: number; height: number }): Pick<T, "x" | "y" | "w" | "h"> {
  const w = Math.sqrt((element.w * element.h * width) / height);
  const h = (w * height) / width;
  return { x: element.x + (element.w - w) / 2, y: element.y + (element.h - h) / 2, w, h };
}

/** How something looks and moves goes over; what it is, says and where it lies does not. */
export function withStyleOf(element: DesignElement, from: DesignElement): DesignElement {
  const { opacity, enter, loop, delay, duration } = from;
  const isLettered = enter === "letters" && element.type !== "text";
  const styled = { ...element, opacity, enter: isLettered ? ("fade" as const) : enter, loop, delay, duration };
  if (styled.type === "text" && from.type === "text") {
    const { font, size, color, bold, italic, align, spacing, leading, shadow, curve, effect, color2 } = from;
    return { ...styled, font, size, color, bold, italic, align, spacing, leading, shadow, curve, effect, color2 };
  }
  if (styled.type === "shape" && from.type === "shape") return { ...styled, paint: from.paint };
  if (styled.type === "photo" && from.type === "photo") return { ...styled, shape: from.shape, fit: from.fit, ground: from.ground, filter: from.filter, light: from.light };
  if ((styled.type === "button" && from.type === "button") || (styled.type === "countdown" && from.type === "countdown")) {
    const { font, size, color, bold, paint, round } = from;
    return { ...styled, font, size, color, bold, paint, round } as DesignElement;
  }
  if (styled.type === "draw" && from.type === "draw") return { ...styled, color: from.color, line: from.line };
  return styled;
}
