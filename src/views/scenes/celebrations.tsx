import { At, Both, Ground, range, Ridge, type Sheet } from "./kit";
import { Bloom, RoseCluster } from "./rose-garden";

/** Where the flowers sit on one half of the arch, from its foot to its top. */
const ARCH_FLOWERS = [[-150, 432, 1], [-156, 392, 0.8], [-150, 350, 0.95], [-156, 305, 0.75], [-150, 262, 1], [-141, 218, 0.9], [-116, 178, 1.05], [-78, 150, 0.95], [-38, 134, 1.05]] as const;

/** A garden wedding: a white arch covered in roses at the end of the aisle. */
export const roses: Sheet[] = [
  { depth: 0, art: <><defs><radialGradient id="gate-light"><stop offset="0" stop-color="#fffdf4" /><stop offset=".45" stop-color="#fffdf4" stop-opacity=".7" /><stop offset="1" stop-color="#fffdf4" stop-opacity="0" /></radialGradient></defs><circle class="gate-light" cy="270" r="330" fill="url(#gate-light)" /><Ridge y={330} height={80} step={700} fill="#dfe8d6" /><Ridge y={368} height={50} step={520} fill="#cbdabf" /></> },
  {
    depth: 1,
    art: range(9).map((i) => (
      <Both>
        <At x={235 + i * 130} y={440} s={i % 2 ? 1 : 0.8}>
          <path d="M-5 0V-90H5V0Z" fill="#9a7b62" />
          <circle cx="0" cy="-125" r="62" fill={i % 2 ? "#a9c09d" : "#94b088"} />
          <circle cx="-34" cy="-96" r="38" fill={i % 2 ? "#b8ccad" : "#a5bd99"} />
        </At>
      </Both>
    )),
  },
  { depth: 2, art: <><Ground y={420} fill="#b9cda9" /><path d="M-46 420H46L150 1300H-150Z" fill="#fbf3ec" /></> },
  {
    depth: 3,
    art: (
      <>
        <path class="gate" pathLength="1" d="M-150 450V270C-150 90 150 90 150 270V450" fill="none" stroke="#fffdfa" stroke-width="16" />
        <path class="gate" pathLength="1" d="M-128 450V274C-128 118 128 118 128 274V450" fill="none" stroke="#eadfd5" stroke-width="5" />
        <Both>
          <path d="M-128 200C-96 250-112 360-126 440H-142V210Z" fill="#fffdfa" opacity="0.85" />
          {ARCH_FLOWERS.map(([x, y, s], i) => <At x={x} y={y}><Bloom step={i}><RoseCluster s={s} /></Bloom></At>)}
        </Both>
        <At x={0} y={130}><Bloom step={9}><RoseCluster s={1.15} /></Bloom></At>
      </>
    ),
  },
  {
    depth: 4,
    art: (
      <Both>
        {range(3).map((i) => (
          <At x={118 + i * 74} y={470 + i * 8} s={1 + i * 0.1}>
            <path d="M-14-6H14L10 40H-10Z" fill="#fffdfa" />
            <path d="M-14-6H14V2H-14Z" fill="#eadfd5" />
            <At x={0} y={-16}><Bloom step={i + 3}><RoseCluster s={0.8} /></Bloom></At>
          </At>
        ))}
      </Both>
    ),
  },
  {
    depth: 5,
    art: (
      <Both>
        {range(12).map((i) => <At x={205 + i * 82} y={520 - (i % 3) * 12}><Bloom step={i % 5}><RoseCluster s={1.25} /></Bloom></At>)}
      </Both>
    ),
  },
];

function Tower({ x, width, height, fill, seed }: { x: number; width: number; height: number; fill: string; seed: number }) {
  const top = 440 - height;
  return (
    <>
      <rect x={x} y={top} width={width} height={height} fill={fill} />
      {range(Math.floor(height / 26) - 1).map((r) =>
        range(Math.floor(width / 18) - 1).map((c) => ((r * 7 + c * 5 + seed) % 3 === 0 ? <rect x={x + 12 + c * 18} y={top + 14 + r * 26} width="8" height="12" fill={(r + c) % 2 ? "#ffd88a" : "#ffb7c9"} /> : null)),
      )}
    </>
  );
}

const SKYLINE = [[-52, 104, 250], [-168, 92, 190], [74, 88, 210], [-262, 78, 150], [186, 80, 164]] as const;

/** New Year's Eve: a lit skyline behind the river. */
export const fireworks: Sheet[] = [
  { depth: 0, art: range(26).map((i) => <Tower x={-1200 + i * 94} width={84} height={96 + ((i * 53) % 90)} fill="#2c2a63" seed={i} />) },
  {
    depth: 2,
    art: (
      <>
        {SKYLINE.map(([x, width, height], i) => <Tower x={x} width={width} height={height} fill={i % 2 ? "#3a2f7c" : "#443592"} seed={i} />)}
        <path d="M0 190V110M-22 190H22L12 166H-12Z" stroke="#443592" stroke-width="7" fill="#443592" />
        <circle cx="0" cy="106" r="7" fill="#ff6f91" />
        <Both>{range(8).map((i) => <Tower x={286 + i * 112} width={96} height={130 + ((i * 71) % 110)} fill={i % 2 ? "#443592" : "#3a2f7c"} seed={i + 3} />)}</Both>
      </>
    ),
  },
  {
    depth: 3,
    art: (
      <>
        <Ground y={438} fill="#1c2358" />
        {range(44).map((i) => <rect x={-1180 + i * 54} y={452 + ((i * 29) % 60)} width={26 + (i % 3) * 14} height="4" rx="2" fill={["#ffd88a", "#ff9fb8", "#8fd8ff"][i % 3]} opacity="0.55" />)}
      </>
    ),
  },
  {
    depth: 4,
    art: (
      <>
        <rect x="-1400" y="440" width="2800" height="9" fill="#141a45" />
        {range(6).map((i) => {
          const x = -1000 + i * 400;
          return (
            <>
              <path d={`M${x - 200} 440Q${x} 560 ${x + 200} 440`} fill="none" stroke="#141a45" stroke-width="7" transform="matrix(1 0 0 -1 0 880)" />
              {range(7).map((c) => <circle cx={x - 150 + c * 50} cy={440 - 60 * (1 - ((c - 3) / 4) ** 2)} r="4" fill="#ffd88a" />)}
            </>
          );
        })}
      </>
    ),
  },
];
