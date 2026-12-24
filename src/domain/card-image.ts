/** Shapes a page can be saved in: a phone screen for a WhatsApp status or story, and a square for a chat or a feed. */
export const IMAGE_SHAPES = ["story", "square"] as const;
export type ImageShape = (typeof IMAGE_SHAPES)[number];

export const isImageShape = (value: unknown): value is ImageShape => IMAGE_SHAPES.some((shape) => shape === value);

/** Size of the drawing in CSS pixels, and how many pixels of the saved file each one becomes: 1080 wide either way. */
export const IMAGE_SIZES: Record<ImageShape, { width: number; height: number; scale: number }> = {
  story: { width: 360, height: 640, scale: 3 },
  square: { width: 540, height: 540, scale: 2 },
};

/** What the drawing's frame sends to the dashboard once the file is ready, or once it failed. */
export type ImageMessage = { type: "card-image"; shape: ImageShape; file: Blob | null };

/** The start of a long text, cut between words. Scripts without spaces are cut between characters. */
export function excerpt(text: string, max: number): string {
  const clean = text.trim();
  const letters = [...clean];
  if (letters.length <= max) return clean;
  const start = letters.slice(0, max).join("");
  const space = Math.max(start.lastIndexOf(" "), start.lastIndexOf("\n"));
  return `${(space > start.length * 0.6 ? start.slice(0, space) : start).replace(/[\s,;:.]+$/, "")}…`;
}
