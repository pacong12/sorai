import type { Child } from "hono/jsx";
import type { PageTheme } from "../../domain/themes";
import { Frangipani, Scroll } from "./bali";
import { MortarBoard } from "./celebrations";
import { At, Flower, Leaf, range } from "./kit";
import { Peony } from "./china";
import { Khatam } from "./arab";
import { Genda } from "./india";
import { Mugunghwa } from "./korea";
import { Sakura } from "./japan";
import { Hibiscus } from "./melayu";
import { MOTION_LOOKS } from "./motion";
import { Garland } from "./party";
import { RoseCluster } from "./rose-garden";
import { Kawung } from "./southeast-asia";

const snowflake = (
  <g fill="none" stroke="#5aa9dd" stroke-width="4" stroke-linecap="round">
    {range(6).map((i) => <path d="M0 0V-34M0-20L-9-29M0-20L9-29" transform={`rotate(${i * 60})`} />)}
  </g>
);
/** A blue and white tile of Lisbon. */
const azulejo = (
  <>
    <rect x="-28" y="-28" width="56" height="56" rx="3" fill="#ffffff" stroke="#2c5fa8" stroke-width="3" />
    {range(4).map((i) => <path d="M0 0C-12-8-10-20 0-24C10-20 12-8 0 0ZM16-24Q24-24 24-16Q16-16 16-24Z" fill="#2c5fa8" transform={`rotate(${i * 90})`} />)}
    <circle r="5" fill="#f3b83f" />
  </>
);

/** Drawn within a radius of 50. Themes that are not here use the pieces that move over their cover. */
const CORNERS: Partial<Record<PageTheme, Child>> = {
  roses: <RoseCluster s={1.05} />,
  party: <Garland at={[[-8, -6, 25], [22, 8, 18], [-2, 26, 15], [-34, 14, 13], [16, -24, 11]]} />,
  bali: <><At x={-10} y={6} r={-90} s={0.9}><Scroll fill="#f6c445" line="#b9801c" /></At><At x={-6} y={10} s={0.9}><Scroll fill="#f6c445" line="#b9801c" /></At><At x={-8} y={8} s={1.15}><Frangipani /></At></>,
  jawa: <><At x={0} y={0} s={1.5}><circle r="21" fill="#3b1a0e" stroke="#e5a93c" stroke-width="2" /><Kawung /></At></>,
  campus: <MortarBoard />,
  alpine: <><circle r="38" fill="#ffffff" />{snowflake}</>,
  portugal: azulejo,
  melayu: <>{[-50, 40, 150].map((r) => <g transform={`rotate(${r})`}><Leaf fill="#2f9f80" /></g>)}<At x={0} y={0} s={1.35}><Hibiscus /></At></>,
  japan: <><At x={-10} y={-8} s={1.35}><Sakura /></At><At x={22} y={12} s={0.95}><Sakura petal="#ffe0e8" heart="#f07f9d" /></At><At x={-8} y={30} s={0.75}><Sakura /></At></>,
  china: <><At x={0} y={6} r={-110}><Leaf fill="#1f8a6b" /></At><At x={0} y={6} r={110}><Leaf fill="#2b9b78" /></At><At x={0} y={0} s={1.15}><Peony /></At></>,
  korea: <><At x={0} y={4} r={-110}><Leaf fill="#2c6b5a" /></At><At x={0} y={4} r={110}><Leaf fill="#3d8a72" /></At><At x={0} y={0} s={1.5}><Mugunghwa /></At></>,
  india: <><At x={0} y={4} r={-110}><Leaf fill="#3c8f4a" /></At><At x={0} y={4} r={110}><Leaf fill="#256b3c" /></At><At x={0} y={0} s={1.5}><Genda /></At></>,
  arab: <At x={0} y={0} s={2.6}><Khatam /></At>,
  mexico: <><At x={-6} y={-4} s={1.6}><Flower petals={8} petal="#e6317e" heart="#ffd25e" /></At><At x={26} y={20} s={0.95}><Flower petals={8} petal="#f7a21b" heart="#6a3fa0" /></At></>,
  france: <>{range(5).map((i) => <g transform={`translate(0 34) rotate(${(i - 2) * 22})`}><path d="M0 0V-44" stroke="#6f9a62" stroke-width="3" />{range(5).map((n) => <ellipse cx={n % 2 ? 4 : -4} cy={-36 - n * 7} rx="5.5" ry="6.5" fill={n % 2 ? "#9b7fd1" : "#c3aeea"} />)}</g>)}</>,
};

const PIECES = [[-8, -6, 1.5], [24, 10, 1], [-4, 28, 0.85]] as const;

export function cornerOf(theme: PageTheme): Child {
  const own = CORNERS[theme];
  if (own) return own;
  const { pieces } = MOTION_LOOKS[theme];
  return <>{PIECES.map(([x, y, s], i) => <At x={x} y={y} s={s}>{pieces[i % pieces.length]}</At>)}</>;
}
