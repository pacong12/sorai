import type { Child } from "hono/jsx";
import { tone } from "./kit";

/** A flake of gold leaf. */
export const fleck = (color: string, turn: number): Child => <path d="M0-9L5-1L2 8L-5 3L-4-5Z" fill={tone(color)} transform={`rotate(${turn}) scale(.8)`} />;

/** A small butterfly seen from above, in the color of the paper. */
export const papilio = (wing: string, spot: string): Child => (
  <g transform="scale(.8)">
    {[1, -1].map((side) => <g transform={`scale(${side} 1)`}><path d="M1 0C6-14 20-16 19-6C19 0 10 2 2 2C12 3 14 11 9 13C4 15 1 7 1 3Z" fill={tone(wing)} stroke={tone(spot)} stroke-width="1" /><circle cx="12" cy="-6" r="2" fill={tone(spot)} /></g>)}
    <path d="M0-6V10" stroke="#4a3a32" stroke-width="2" stroke-linecap="round" />
  </g>
);

/** Light through a pierced lamp: an eight-pointed star. */
export const spark8 = (color: string): Child => <><circle r="17" fill={tone("glow")} opacity=".2" />{[0, 45].map((turn) => <path d="M-7-7H7V7H-7Z" fill="none" stroke={tone(color)} stroke-width="2" transform={`rotate(${turn})`} />)}<circle r="2.4" fill={tone(color)} /></>;

/** A petal of wet paint. */
export const paint = (color: string, rim: string): Child => <><path d="M-2-15C12-14 15 2 6 13C-3 18-14 8-12-4C-11-10-8-14-2-15Z" fill={tone(color)} opacity=".75" /><path d="M-2-15C12-14 15 2 6 13" fill="none" stroke={tone(rim)} stroke-width="1.6" opacity=".6" /></>;

/** A gold coin with a flower stamped in it. */
export const coin = (): Child => <><circle r="12" fill={tone("gold")} /><circle r="9" fill="none" stroke={tone("cloth")} stroke-width="1.2" />{[0, 45, 90, 135].map((turn) => <ellipse rx="2.2" ry="7" fill={tone("shine")} transform={`rotate(${turn})`} />)}</>;

/** A swallow over the lake. */
export const swallow = (): Child => <path d="M-19-7C-9-10-3-5 1-1C5-8 12-12 19-12C14-6 10-1 6 3L13 11L3 7C-3 9-8 7-11 3C-7 3-4 2-2 1C-8-3-13-6-19-7Z" fill={tone("hill")} />;
