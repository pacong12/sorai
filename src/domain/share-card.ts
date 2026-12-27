import { formatDate } from "./datetime";
import type { NameFont } from "./name-fonts";
import type { PageTheme } from "./themes";

/** T-083: the picture a chat app shows beside the link of a page. */
export const SHARE_SIZE = { width: 1200, height: 630 };

export type ShareCard = { theme: PageTheme; tint?: string | undefined; /** File name of the drawing, from scenePicture(). */ picture: string; nameFont: NameFont; title: string; line: string };

const MAX_TITLE = 60;
/** Our letters cover Western European languages. Other scripts would come out as empty boxes. */
const DRAWABLE = /^[\u0020-\u007e\u00a0-\u00ff\u0152\u0153\u2013\u2014\u2018\u2019\u201c\u201d\u2026]*$/;

/** What our letters can draw, shortened to two lines; empty when they cannot. The title of the link still carries the full text. */
export function drawable(text: string): string {
  const line = text.replace(/\s+/g, " ").trim();
  if (!DRAWABLE.test(line)) return "";
  return line.length > MAX_TITLE ? `${line.slice(0, MAX_TITLE - 1).trimEnd()}…` : line;
}

/** The day in the language of the page, or in English where our letters do not reach. */
export const shareDay = (startsAt: string, locale: string): string => drawable(formatDate(startsAt.slice(0, 10), locale) ?? "") || drawable(formatDate(startsAt.slice(0, 10), "en") ?? "");
