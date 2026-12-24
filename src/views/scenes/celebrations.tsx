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
