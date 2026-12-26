/** T-080: letters for the names and headings, all under the SIL Open Font License and served by us. The families are declared in src/name-fonts.css. */
export const NAME_FONTS = {
  classic: "DM Serif Display",
  script: "Great Vibes",
  elegant: "Playfair Display",
  slender: "Cormorant Garamond",
  modern: "Josefin Sans",
  playful: "Fredoka",
} as const;

export type NameFont = keyof typeof NAME_FONTS;
export const NAME_FONT_CODES = Object.keys(NAME_FONTS) as [NameFont, ...NameFont[]];
