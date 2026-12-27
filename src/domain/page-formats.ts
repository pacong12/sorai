import { type Occasion, occasionSpec } from "./occasions";

/**
 * The shape a page takes for its guests. The occasion decides what a page says and which formats it can take;
 * the theme only decides how it is drawn.
 */
export const PAGE_FORMATS = ["scroll", "sheet", "poster", "envelope", "fold", "story", "ticket", "book", "cake", "wrapped", "canvas"] as const;
export type PageFormat = (typeof PAGE_FORMATS)[number];

/** Formats per occasion, the one a new page starts with first. Only cards fold; only invitations are a poster or a ticket. */
export const OCCASION_FORMATS: Record<Occasion, readonly [PageFormat, ...PageFormat[]]> = {
  wedding: ["scroll", "envelope", "book"],
  birthday: ["poster", "story", "sheet"],
  aqiqah: ["sheet", "scroll"],
  khitanan: ["sheet", "scroll"],
  syukuran: ["sheet", "scroll"],
  graduation: ["poster", "story", "ticket"],
  gathering: ["ticket", "poster", "sheet"],
  anniversary: ["book", "story", "envelope", "wrapped"],
  engagement: ["envelope", "scroll", "book"],
  baby_shower: ["poster", "sheet", "story"],
  housewarming: ["sheet", "poster", "ticket"],
  eid_fitr: ["fold", "envelope", "sheet"],
  christmas: ["fold", "story", "sheet"],
  lunar_new_year: ["envelope", "fold", "sheet"],
  new_year: ["story", "sheet", "fold", "wrapped"],
  thank_you: ["sheet", "fold"],
  congratulations: ["sheet", "fold"],
  birthday_card: ["fold", "cake", "story", "book", "wrapped"],
  valentine: ["envelope", "fold", "story", "wrapped"],
  mothers_day: ["fold", "book", "story"],
};

export const isPageFormat = (value: string | undefined): value is PageFormat => PAGE_FORMATS.some((format) => format === value);

/** What the owner can choose. Pages from before formats existed keep the long page they have. */
export function formatChoices(occasion: string, current?: PageFormat): readonly PageFormat[] {
  const offered: readonly PageFormat[] = Object.hasOwn(OCCASION_FORMATS, occasion) ? OCCASION_FORMATS[occasion as Occasion] : ["scroll"];
  return current && !offered.includes(current) ? [...offered, current] : offered;
}

/** What an owner can pick for their own page: every page can also be drawn from scratch (T-103, T-112). There is nothing to show of that in the catalog, so formatChoices leaves it out. */
export function ownFormats(occasion: string, current?: PageFormat): readonly PageFormat[] {
  const offered = formatChoices(occasion, current);
  return occasionSpec(occasion) && !offered.includes("canvas") ? [...offered, "canvas"] : offered;
}
