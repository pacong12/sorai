import { isOccasion, type Occasion } from "./occasions";

/** T-040: how the photos of a gallery are arranged. The theme draws their frames. */
export const GALLERY_LAYOUTS = ["grid", "mosaic", "reel", "spotlight", "stack"] as const;
export type GalleryLayout = (typeof GALLERY_LAYOUTS)[number];

export const isGalleryLayout = (value: string | undefined): value is GalleryLayout => GALLERY_LAYOUTS.some((layout) => layout === value);

const STARTS_WITH: Partial<Record<Occasion, GalleryLayout>> = {
  wedding: "spotlight",
  engagement: "spotlight",
  anniversary: "spotlight",
  valentine: "stack",
  baby_shower: "stack",
  birthday: "stack",
  birthday_card: "stack",
  graduation: "reel",
  gathering: "reel",
};
/** What a new page starts with; the owner can pick another. */
export const defaultGalleryLayout = (occasion: string): GalleryLayout => (isOccasion(occasion) && STARTS_WITH[occasion]) || "mosaic";

/** How much room a photo takes: `big` is two by two, `wide` two by one, `full` the whole row, `one` a single cell. */
export type Tile = "big" | "wide" | "full" | "one";
const LEFTOVERS: readonly (readonly Tile[])[] = [[], ["full"], ["wide", "wide"], ["wide", "one", "one"]];
const COLUMNS = 4;

/** Tiles for a mosaic of any size that leave no hole, in four columns or in two. */
export function mosaicTiles(count: number): Tile[] {
  if (count <= 0) return [];
  if (count === 1) return ["full"];
  if (count === 2) return ["big", "big"];
  if (count === 3) return ["big", "wide", "wide"];
  if (count === 4) return ["big", "one", "one", "wide"];
  const rest = count - 5;
  return ["big", "one", "one", "one", "one", ...Array.from({ length: rest - (rest % COLUMNS) }, (): Tile => "one"), ...(LEFTOVERS[rest % COLUMNS] ?? [])];
}
