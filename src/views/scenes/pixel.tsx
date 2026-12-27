import type { Child } from "hono/jsx";
import { At, Both, range, type Sheet, tone } from "./kit";

const FAR = tone("far");
const NEAR = tone("near");
const GRASS = tone("grass");
const TREE = tone("tree");
const ROOF = tone("roof");
const SUN = tone("sun");
const INK = tone("ink");
const WHITE = "#fffdf2";
const WOOD = "#9c6237";
const DARK_WOOD = "#6e4225";
const SKIN = "#f2c39b";
const HAIR = "#4a2f27";
const CLOTH = "#3f6fb0";
const ROSE = "#ee6f94";
const WATER = "#6cc0e8";

const PAINT: Readonly<Record<string, string>> = { K: INK, W: WHITE, S: SKIN, H: HAIR, R: ROOF, G: TREE, L: GRASS, Y: SUN, B: WOOD, D: DARK_WOOD, C: CLOTH, P: ROSE, A: WATER, E: "#c9ccd6" };

/** A little picture from rows of letters; the foot of its middle is at 0,0 and one square is u wide. */
export const Sprite = ({ rows, u = 4, paint = {} }: { rows: readonly string[]; u?: number; paint?: Readonly<Record<string, string>> }) => {
  const width = Math.max(...rows.map((row) => row.length));
  const shapes = new Map<string, string>();
  rows.forEach((row, y) => {
    for (const run of row.matchAll(/([A-Z])\1*/g)) {
      const letter = run[1] ?? "";
      shapes.set(letter, `${shapes.get(letter) ?? ""}M${(run.index - width / 2) * u} ${(y - rows.length) * u}h${run[0].length * u}v${u}h${-run[0].length * u}z`);
    }
  });
  return <g shape-rendering="crispEdges">{[...shapes].map(([letter, d]) => <path d={d} fill={paint[letter] ?? PAINT[letter] ?? INK} />)}</g>;
};

const HOUSE = ["......RRRRRRRRRR......", ".....RRRRRRRRRRRR.....", "....RRRRRRRRRRRRRR....", "...RRRRRRRRRRRRRRRR...", "..RRRRRRRRRRRRRRRRRR..", ".RRRRRRRRRRRRRRRRRRRR.", "RRRRRRRRRRRRRRRRRRRRRR", "..WWWWWWWWWWWWWWWWWW..", "..WWBBBBWWWWWWBBBBWW..", "..WWBYYBWWWWWWBYYBWW..", "..WWBYYBWWDDWWBYYBWW..", "..WWBBBBWDBBDWBBBBWW..", "..WWWWWWWDBBDWWWWWWW..", "..WWPPPPWDBYDWPPPPWW..", "..WWGGGGWDBBDWGGGGWW..", "..EEEEEEEDBBDEEEEEEE.."] as const;
const TREE_ROWS = ["....GGGG....", "..GGGGGGGG..", ".GGLLGGGGGG.", "GGLLGGGGGGGG", "GGGGGGGGLGGG", "GGGGGGGLLGGG", ".GGGGGGGGGG.", "..GGGGGGGG..", ".....DD.....", ".....DD.....", ".....DD....."] as const;
const CLOUD = ["....WWWW........", "..WWWWWWWW.WWW..", ".WWWWWWWWWWWWWW.", "WWWWWWWWWWWWWWWW"] as const;
const HEARTS = [".PP..PP.", "PPPPPPPP", "PWPPPPPP", "PPPPPPPP", ".PPPPPP.", "..PPPP..", "...PP..."] as const;
const FLOWER = [".P.P.", "PPYPP", ".PPP.", "..L..", ".LL..", "..L.."] as const;
const COIN = [".YYYY.", "YYWWYY", "YWYYYY", "YWYYYY", "YYYYYY", ".YYYY."] as const;
const BIRD = ["..CC......", ".CCCC..CCC", "YCKCCCCCC.", ".CCCCWCC..", "..CCWWC...", "...B.B...."] as const;
const GROOM = ["...HHHHH...", "..HHHHHHH..", "..HSSSSSH..", "..SKSSSKS..", "..SSSSSSS..", "...SSSSS...", "..KKWRWKK..", ".KKKWRWKKK.", ".KKKWWWKKK.", ".SKKKWKKKS.", "...KKKKK...", "...KK.KK...", "...KK.KK...", "..DDD.DDD.."] as const;
const BRIDE = ["..WWHHHWW..", ".WWHHHHHWW.", ".WHHSSSHHW.", ".WHKSSSKHW.", ".WHSSSSSHW.", ".WWSSSSSWW.", ".W.WWWWW.W.", "...WWWWW...", "..SWWWWWS..", "..SPPGPPS..", "..WWPPPWW..", ".WWWWWWWWW.", "WWWWWWWWWWW", "WWWWWWWWWWW"] as const;
const KID = ["...HHHHH...", "..HHHHHHH..", "..HSSSSSH..", "..SKSSSKS..", "..SSSSSSS..", "...SPPPS...", "S.CCCCCCC.S", ".SCCYYYCCS.", "..CCYYYCC..", "...CCCCC...", "...BB.BB...", "..KKK.KKK.."] as const;
const CAKE = [".....Y......", ".....W......", "...PPPPPP...", "...PWPPWP...", "...WWWWWW...", ".PPPPPPPPPP.", ".PWPPWPPWPP.", ".WWWWWWWWWW.", ".WWWWWWWWWW.", "EEEEEEEEEEEE"] as const;
const CHEST = [".BBBBBBBBBB.", "BBBBBBBBBBBB", "DDDDDDDDDDDD", "BBBBBYYBBBBB", "BBBBBYYBBBBB", "BBBBBBBBBBBB", "DDDDDDDDDDDD"] as const;
const CAT = ["K....K....", "KK..KK....", "KKKKKK...K", "KYKKYK...K", "KKPKKK..KK", ".KKKKKKKK.", "..KKKKKKK.", "..KK..KK..", "..KK..KK.."] as const;

/** Hills in steps, wider than any screen. */
const Steps = ({ y, fill, rise, wide }: { y: number; fill: string; rise: number; wide: number }) => {
  const heights = [0, 1, 2, 3, 3, 2, 2, 1, 0, 0, 1, 1, 2, 1, 1, 0];
  const count = Math.ceil(3200 / wide);
  return <path d={`M-1600 900V${y}${range(count).map((i) => `V${y - (heights[i % heights.length] ?? 0) * rise}h${wide}`).join("")}V900Z`} fill={fill} shape-rendering="crispEdges" />;
};
const Fence = ({ count }: { count: number }) => <g shape-rendering="crispEdges">{range(count).map((i) => <path d={`M${i * 28} 0v-28h8v28zM${i * 28 + 8} -22h20v6h-20zM${i * 28 + 8} -10h20v6h-20z`} fill={WOOD} />)}</g>;

/** A village in a game, built square by square. */
export const pixel: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        <g shape-rendering="crispEdges"><path d="M-158 92h64v-16h16v-16h16v-64h-16v-16h-16v-16h-64v16h-16v16h-16v64h16v16h16Z" fill={SUN} /></g>
        {([[-60, 30, 6, 0], [150, -40, 8, 3], [-330, -30, 9, 5], [420, 60, 7, 2], [-620, 70, 8, 6], [720, -10, 9, 1], [-900, 10, 7, 4], [1010, 80, 8, 7]] as const).map(([x, y, u, step]) => <g class={`pixel-cloud step-${step}`}><At x={x} y={y}><Sprite rows={CLOUD} u={u} /></At></g>)}
        <g class="pixel-hill"><Steps y={330} fill={FAR} rise={32} wide={56} /></g>
      </>
    ),
  },
  { depth: 1, art: <><g class="pixel-hill step-2"><Steps y={392} fill={NEAR} rise={20} wide={40} /></g><Both>{range(7).map((i) => <g class={`pixel-drop step-${i}`}><At x={140 + i * 150} y={384 - (i % 2) * 14}><Sprite rows={TREE_ROWS} u={6} /></At></g>)}</Both></> },
  {
    depth: 2,
    art: (
      <>
        <g shape-rendering="crispEdges"><path d="M-1600 404H1600V900H-1600Z" fill={GRASS} /><path d="M-24 404h48v24h16v32h24v40h32v400h-192v-400h32v-40h24v-32h16Z" fill="#ecd9a6" />{range(60).map((i) => <path d={`M${((i * 137) % 2600) - 1300} ${424 + ((i * 53) % 84)}h4v-8h4v8h4v4h-12Z`} fill={TREE} opacity=".6" />)}</g>
        <Both>{range(5).map((i) => <g class={`pixel-drop step-${(i + 2) % 8}`}><At x={146 + i * 232} y={i % 2 ? 440 : 432}><Sprite rows={HOUSE} u={7} paint={i % 2 ? { R: CLOTH } : {}} /></At></g>)}{range(12).map((i) => <g class={`pixel-drop step-${i % 8}`}><At x={102 + i * 74} y={488 + (i % 3) * 8}><Sprite rows={FLOWER} u={5} paint={i % 2 ? { P: SUN, Y: ROOF } : {}} /></At></g>)}</Both>
        <At x={236} y={478}><Fence count={44} /></At><At x={-1468} y={478}><Fence count={44} /></At>
      </>
    ),
  },
];

const COUPLES: readonly string[] = ["", "wedding", "anniversary", "engagement", "valentine"];
const CAKES: readonly string[] = ["birthday", "birthday_card", "baby_shower", "aqiqah", "khitanan"];

/** The players: a couple under a heart, a child with a cake, or an opened treasure chest with a cat. */
export function pixelProps(occasion: string): Child {
  if (COUPLES.includes(occasion)) return <><g class="pixel-walk pixel-walk-left"><At x={-42} y={492}><g class="pixel-step"><Sprite rows={GROOM} u={7} /></g></At></g><g class="pixel-walk"><At x={42} y={492}><g class="pixel-step step-2"><Sprite rows={BRIDE} u={7} /></g></At></g><At x={0} y={380}><g class="pixel-beat"><Sprite rows={HEARTS} u={6} /></g></At></>;
  if (CAKES.includes(occasion)) return <><g class="pixel-walk pixel-walk-left"><At x={-52} y={492}><g class="pixel-step"><Sprite rows={KID} u={7.4} /></g></At></g><g class="pixel-drop step-5"><At x={44} y={494}><Sprite rows={CAKE} u={8} /></At></g><At x={112} y={496}><g class="pixel-step step-3"><Sprite rows={CAT} u={5} /></g></At></>;
  return <><g class="pixel-drop step-4"><At x={0} y={492}><Sprite rows={CHEST} u={9} /></At></g>{range(5).map((i) => <At x={(i - 2) * 34} y={414 - (i % 2) * 22}><g class={`pixel-coin step-${i}`}><Sprite rows={i === 2 ? HEARTS : COIN} u={i === 2 ? 5 : 4} /></g></At>)}<At x={-92} y={494}><g class="pixel-step"><Sprite rows={CAT} u={6} /></g></At><At x={88} y={492}><g class="pixel-step step-3"><Sprite rows={KID} u={5.6} /></g></At></>;
}
export const PixelHeart = () => <At x={0} y={14}><Sprite rows={HEARTS} u={4} /></At>;
export const PixelCoin = () => <At x={0} y={12}><Sprite rows={COIN} u={4} /></At>;
export const PixelBloom = () => <At x={0} y={40}><Sprite rows={FLOWER} u={13} /></At>;

/** Bunting between two posts. */
export const pixelValance = (
  <svg viewBox="-1200 0 2400 72" preserveAspectRatio="xMidYMin slice" shape-rendering="crispEdges">
    <rect x="-1200" width="2400" height="16" fill={GRASS} />{range(100).map((i) => <rect x={-1200 + i * 24} y="16" width="24" height={[8, 14, 6, 18, 10][i % 5]} fill={GRASS} />)}{range(100).map((i) => <rect x={-1200 + i * 24} y="0" width="12" height={[6, 10, 4, 12, 8][i % 5]} fill={TREE} />)}{range(34).map((i) => <g class={`pixel-flag step-${i % 8}`}><path d={`M${-1176 + i * 72} 26h40v24h-8v8h-8v8h-8v-8h-8v-8h-8Z`} fill={[ROOF, SUN, CLOTH, ROSE][i % 4]} /></g>)}
  </svg>
);

const heading = <svg viewBox="-130 0 260 60" class="h-14"><Both>{range(5).map((i) => <g class={`pixel-blink step-${i}`}><rect x={34 + i * 17} y="28" width="10" height="10" fill={[ROOF, SUN, GRASS, CLOTH, ROSE][i]} shape-rendering="crispEdges" /></g>)}</Both><At x={0} y={52}><g class="pixel-beat"><Sprite rows={HEARTS} u={6} /></g></At></svg>;
const seal = <svg viewBox="-26 -26 52 52"><At x={0} y={20}><Sprite rows={HEARTS.map((row) => row.replaceAll("W", "P"))} u={5.6} paint={{ P: "currentColor" }} /></At></svg>;
const band = <svg viewBox="-1200 0 2400 56" preserveAspectRatio="xMidYMid slice" class="h-14 w-full" shape-rendering="crispEdges"><rect x="-1200" y="16" width="2400" height="40" fill={DARK_WOOD} /><rect x="-1200" width="2400" height="16" fill={GRASS} />{range(100).map((i) => <rect x={-1200 + i * 24} y="16" width="24" height={[8, 4, 12, 6][i % 4]} fill={GRASS} />)}{range(76).map((i) => <rect x={-1190 + i * 32} y={34 + (i % 3) * 6} width="8" height="6" fill={WOOD} />)}</svg>;
const ending = (
  <svg viewBox="-450 0 900 190" preserveAspectRatio="xMidYMax slice" class="h-40 w-full md:aspect-[900/190] md:h-auto">
    <g transform="translate(0 -250)"><Steps y={380} fill={FAR} rise={16} wide={40} /></g><g transform="translate(0 -250)"><Steps y={404} fill={NEAR} rise={10} wide={28} /></g><path d="M-1200 160H1200V190H-1200Z" fill={GRASS} />
    {range(9).map((i) => <At x={(i - 4) * 214} y={166}><Sprite rows={HOUSE} u={4.6} paint={i % 2 ? { R: CLOTH } : {}} /></At>)}{range(20).map((i) => <At x={(i - 9.5) * 107} y={i % 2 ? 170 : 186}><Sprite rows={i % 2 ? TREE_ROWS : FLOWER} u={i % 2 ? 4.4 : 4} /></At>)}<At x={56} y={184}><g class="pixel-step"><Sprite rows={CAT} u={3.6} /></g></At>
  </svg>
);

const edge = (w: number, h: number, u: number, wide: number) => `M${u * 2} 0H${w - u * 2}V${u}H${w - u}V${u * 2}H${w}V${h - u * 2}H${w - u}V${h - u}H${w - u * 2}V${h}H${u * 2}V${h - u}H${u}V${h - u * 2}H0V${u * 2}H${u}V${u}H${u * 2}ZM${wide} ${wide}V${h - wide}H${w - wide}V${wide}Z`;
const Border = ({ w, h, color }: { w: number; h: number; color: string }) => <g shape-rendering="crispEdges" fill-rule="evenodd"><path d={edge(w, h, 8, 26)} fill={INK} /><path d={edge(w - 12, h - 12, 8, 14)} transform="translate(6 6)" fill={color} /><path d={`M16 16H${w - 16}V22H16Z`} fill={WHITE} opacity=".6" /></g>;
const frame = (name: string, w: number, h: number, color: string, extra: Child) => ({ name, box: `0 0 ${w} ${h}`, over: <><Border w={w} h={h} color={color} />{extra}</> });
const screen = frame("pixel-screen", 300, 400, ROOF, <><g shape-rendering="crispEdges"><path d="M20 330H280V380H20Z" fill={INK} /><path d="M26 336H274V374H26Z" fill={WHITE} /></g>{range(3).map((i) => <At x={62 + i * 38} y={368}><Sprite rows={HEARTS} u={3.6} /></At>)}<At x={216} y={368}><Sprite rows={COIN} u={4} /></At><path d="M236 350h26v8h-26z" fill={INK} /><At x={150} y={14}><Sprite rows={BIRD} u={5} /></At></>);
const tile = frame("pixel-tile", 300, 300, SUN, <><At x={40} y={300}><Sprite rows={FLOWER} u={9} /></At><At x={258} y={300}><Sprite rows={HEARTS} u={7} /></At></>);
const portrait = frame("pixel-portrait", 300, 380, GRASS, <><At x={42} y={380}><Sprite rows={TREE_ROWS} u={6} /></At><At x={256} y={380}><Sprite rows={FLOWER} u={9} /></At></>);
const wide = frame("pixel-wide", 300, 210, CLOTH, <><At x={52} y={210}><Sprite rows={CAT} u={5.4} /></At><At x={262} y={210}><Sprite rows={CHEST} u={5.6} /></At></>);

/** Inside of the game, as src/views/scenes/body.tsx asks of every theme. */
export const PIXEL_BODY = { heading, seal, band, ending, frames: { arch: screen, circle: tile, polaroid: tile, portrait, wide } };
