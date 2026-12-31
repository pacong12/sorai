import type { Child } from "hono/jsx";
import type { PageTheme } from "../../domain/themes";
import { Frangipani, Scroll } from "./bali";
import { Emblem } from "./campus";
import { At, Leaf, range, tone } from "./kit";
import { Peony } from "./china";
import { Edelweiss } from "./alpine";
import { Khatam } from "./arab";
import { Genda } from "./india";
import { Mugunghwa } from "./korea";
import { Sakura } from "./japan";
import { Hibiscus } from "./melayu";
import { MOTION_LOOKS } from "./motion";
import { Garland } from "./party";
import { Star } from "./fireworks";
import { Lavender } from "./france";
import { Dahlia } from "./mexico";
import { Azulejo } from "./portugal";
import { RoseCluster } from "./rose-garden";
import { Gorga } from "./batak";
import { Spray } from "./bouquet";
import { Jasmine } from "./gebyok";
import { Posy } from "./letter";
import { Tile8 } from "./mihrab";
import { MinangBloom } from "./minang";
import { PixelBloom } from "./pixel";
import { Bouquet } from "./velvet";
import { Daisy } from "./vinyl";
import { Kawung } from "./southeast-asia";

/** Drawn within a radius of 50. Themes that are not here use the pieces that move over their cover. */
const CORNERS: Partial<Record<PageTheme, Child>> = {
  velvet: <At x={0} y={24}><Bouquet s={0.9} /></At>,
  gebyok: <><At x={-6} y={-4} s={1.5}><Jasmine /></At><At x={26} y={24} s={0.8}><Jasmine /></At></>,
  letter: <At x={0} y={4} s={0.86}><Posy /></At>,
  mihrab: <Tile8 s={1.7} />,
  bouquet: <At x={0} y={0} s={0.7}><Spray full={false} /></At>,
  pixel: <PixelBloom />,
  vinyl: <At x={0} y={0} s={1.7}><Daisy /></At>,
  minang: <MinangBloom />,
  batak: <><circle r="42" fill={tone("dark")} stroke={tone("cloth")} stroke-width="5" /><At x={3} y={-4} s={1.9}><Gorga /></At></>,
  roses: <RoseCluster s={1.05} />,
  party: <Garland at={[[-8, -6, 25], [22, 8, 18], [-2, 26, 15], [-34, 14, 13], [16, -24, 11]]} />,
  bali: <><At x={-10} y={6} r={-90} s={0.9}><Scroll fill="#f6c445" line="#b9801c" /></At><At x={-6} y={10} s={0.9}><Scroll fill="#f6c445" line="#b9801c" /></At><At x={-8} y={8} s={1.15}><Frangipani /></At></>,
  jawa: <><At x={0} y={0} s={1.5}><circle r="21" fill="#3b1a0e" stroke="#e5a93c" stroke-width="2" /><Kawung /></At></>,
  campus: <Emblem />,
  fireworks: <><At x={-4} y={-2} s={1.7}><Star /></At><At x={26} y={22} r={16} s={0.9}><Star fill="#fff6df" /></At></>,
  alpine: <At x={0} y={0} s={2}><Edelweiss /></At>,
  portugal: <At x={0} y={0} s={1.7}><Azulejo /></At>,
  melayu: <>{[-50, 40, 150].map((r) => <g transform={`rotate(${r})`}><Leaf fill="#2f9f80" /></g>)}<At x={0} y={0} s={1.35}><Hibiscus /></At></>,
  japan: <><At x={-10} y={-8} s={1.35}><Sakura /></At><At x={22} y={12} s={0.95}><Sakura petal="#ffe0e8" heart="#f07f9d" /></At><At x={-8} y={30} s={0.75}><Sakura /></At></>,
  china: <><At x={0} y={6} r={-110}><Leaf fill="#1f8a6b" /></At><At x={0} y={6} r={110}><Leaf fill="#2b9b78" /></At><At x={0} y={0} s={1.15}><Peony /></At></>,
  korea: <><At x={0} y={4} r={-110}><Leaf fill="#2c6b5a" /></At><At x={0} y={4} r={110}><Leaf fill="#3d8a72" /></At><At x={0} y={0} s={1.5}><Mugunghwa /></At></>,
  india: <><At x={0} y={4} r={-110}><Leaf fill="#3c8f4a" /></At><At x={0} y={4} r={110}><Leaf fill="#256b3c" /></At><At x={0} y={0} s={1.5}><Genda /></At></>,
  arab: <At x={0} y={0} s={2.6}><Khatam /></At>,
  mexico: <><At x={0} y={4} r={-110}><Leaf fill="#176b4c" /></At><At x={0} y={4} r={110}><Leaf fill="#1f8f63" /></At><At x={0} y={0} s={1.6}><Dahlia /></At></>,
  france: <>{range(5).map((i) => <g transform={`translate(0 34) rotate(${(i - 2) * 22}) scale(.72)`}><Lavender /></g>)}</>,
};

const PIECES = [[-8, -6, 1.5], [24, 10, 1], [-4, 28, 0.85]] as const;

export function cornerOf(theme: PageTheme): Child {
  const own = CORNERS[theme];
  if (own) return own;
  const { pieces } = MOTION_LOOKS[theme];
  return <>{PIECES.map(([x, y, s], i) => <At x={x} y={y} s={s}>{pieces[i % pieces.length]}</At>)}</>;
}
