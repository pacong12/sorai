/** T-076: what a guest may put beside a wish. The pictures are Microsoft's Fluent Emoji (MIT), kept in public/stickers. The character is read out in the guest's own language. */
export const STICKERS = {
  heart: "❤️",
  smile: "🥰",
  party: "🎉",
  clap: "👏",
  thanks: "🙏",
  sparkles: "✨",
  rose: "🌹",
  bouquet: "💐",
  ring: "💍",
  cake: "🎂",
  balloon: "🎈",
  gift: "🎁",
} as const;

export type Sticker = keyof typeof STICKERS;
export const STICKER_NAMES = Object.keys(STICKERS) as [Sticker, ...Sticker[]];
export const stickerPicture = (name: Sticker): string => `/stickers/${name}.webp`;
