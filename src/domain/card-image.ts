/** Shapes a page can be saved in: a phone screen for a WhatsApp status or story, a square for a chat or a feed, and two paper sizes. */
export const IMAGE_SHAPES = ["story", "square", "a5", "a6"] as const;
export type ImageShape = (typeof IMAGE_SHAPES)[number];

export const isImageShape = (value: unknown): value is ImageShape => IMAGE_SHAPES.some((shape) => shape === value);

/** Size of the drawing in CSS pixels, and how many pixels of the saved file each one becomes: 1080 wide on a screen, over 300 per inch on paper. The paper sizes include the bleed. */
export const IMAGE_SIZES: Record<ImageShape, { width: number; height: number; scale: number }> = {
  story: { width: 360, height: 640, scale: 3 },
  square: { width: 540, height: 540, scale: 2 },
  a5: { width: 375, height: 526, scale: 5 },
  a6: { width: 375, height: 520, scale: 4 },
};

/** Millimetres after cutting, for the shapes that become a PDF. */
export const PAPER_SIZES: Partial<Record<ImageShape, { width: number; height: number }>> = {
  a5: { width: 148, height: 210 },
  a6: { width: 105, height: 148 },
};

/** What the drawing's frame sends to the dashboard once the file is ready, or once it failed. */
export type ImageMessage = { type: "card-image"; shape: ImageShape; file: Blob; preview: Blob } | { type: "card-image"; shape: ImageShape; file: null };

/** The start of a long text, cut between words. Scripts without spaces are cut between characters. */
export function excerpt(text: string, max: number): string {
  const clean = text.trim();
  const letters = [...clean];
  if (letters.length <= max) return clean;
  const start = letters.slice(0, max).join("");
  const space = Math.max(start.lastIndexOf(" "), start.lastIndexOf("\n"));
  return `${(space > start.length * 0.6 ? start.slice(0, space) : start).replace(/[\s,;:.]+$/, "")}…`;
}
