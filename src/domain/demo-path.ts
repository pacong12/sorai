import type { Occasion } from "./occasions";
import { OCCASION_FORMATS, type PageFormat } from "./page-formats";
import type { PageTheme } from "./themes";

/** The public demo of an occasion in a theme, in the format a new page starts with and, for a theme with several, in one of its colors. */
export const demoPath = (occasion: Occasion, theme: PageTheme, format: PageFormat = OCCASION_FORMATS[occasion][0], tint = ""): string => `/demo/${occasion}/${theme}/${format}${tint && `?tint=${tint}`}`;
