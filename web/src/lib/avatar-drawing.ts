/** Soft tints of the brand colours: the drawing is black and white, and has to stand out in the dark theme too. */
const BACKGROUNDS = ["#ffd9e8", "#ffe7a3", "#dcd3ff", "#c9ecdf", "#cfe6fb"]

/** Loaded once, on its own: the drawings are the largest part of a screen that only needs one of them. */
let drawing: Promise<(seed: string) => string> | undefined
export const loadDrawing = () =>
  (drawing ??= Promise.all([import("@dicebear/core/lite"), import("@dicebear/styles/notionists.json")]).then(([{ Avatar, Style }, definition]) => {
    const style = new Style(definition.default)
    return (seed) => new Avatar(style, { seed, size: 96, backgroundColor: BACKGROUNDS }).toDataUri()
  }))
