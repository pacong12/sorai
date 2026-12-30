import { ORNAMENTS, type OrnamentName } from "./ornaments";

/** Pictures to lay on a design: Microsoft's Fluent Emoji (MIT), copied to public/assets/decor by scripts/build-design.ts. The names are theirs. */
export const DECOR = {
  party: ["balloon", "wrapped-gift", "party-popper", "confetti-ball", "birthday-cake", "shortcake", "cupcake", "doughnut", "candle", "clinking-glasses", "bottle-with-popping-cork", "ribbon", "sparkler", "fireworks"],
  love: ["red-heart", "two-hearts", "sparkling-heart", "heart-with-arrow", "love-letter", "envelope", "ring", "gem-stone", "kiss-mark", "teddy-bear"],
  flowers: ["bouquet", "rose", "tulip", "sunflower", "hibiscus", "cherry-blossom", "blossom", "lotus", "herb", "leafy-green", "seedling", "potted-plant", "four-leaf-clover", "maple-leaf", "fallen-leaf"],
  season: ["star-and-crescent", "mosque", "crescent-moon", "red-envelope", "red-paper-lantern", "firecracker", "dragon", "moon-cake", "dumpling", "christmas-tree", "santa-claus", "deer", "snowman", "snowflake", "bell", "pine-decoration", "tanabata-tree", "evergreen-tree"],
  sky: ["sparkles", "star", "glowing-star", "sun", "rainbow", "cloud", "ringed-planet", "airplane"],
  friends: ["butterfly", "dove", "bird", "hatching-chick", "rabbit", "cat-face", "dog-face", "panda", "unicorn", "camel", "ewe"],
  more: ["graduation-cap", "trophy", "crown", "books", "camera", "musical-notes", "guitar", "hot-beverage", "strawberry", "cherries", "baby-bottle", "house", "palm-tree"],
} as const;

export type DecorGroup = keyof typeof DECOR;
type EmojiName = (typeof DECOR)[DecorGroup][number];
export type DecorName = EmojiName | OrnamentName;
export const DECOR_GROUPS = Object.keys(DECOR) as DecorGroup[];
export const EMOJI_NAMES = Object.values(DECOR).flat() as EmojiName[];
export const DECOR_NAMES = [...EMOJI_NAMES, ...ORNAMENTS] as [DecorName, ...DecorName[]];
export const decorPicture = (name: DecorName) => `/assets/decor/${name}.svg`;
