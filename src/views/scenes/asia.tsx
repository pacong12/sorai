import type { Child } from "hono/jsx";
import { At, Both, Ground, range, type Sheet } from "./kit";

type WallProps = { half: number; top: number; width: number; fill: string; trim: string; children?: Child };

const STAR8 = "M0-10L2.9-7.1L7.1-7.1L7.1-2.9L10 0L7.1 2.9L7.1 7.1L2.9 7.1L0 10L-2.9 7.1L-7.1 7.1L-7.1 2.9L-10 0L-7.1-2.9L-7.1-7.1L-2.9-7.1Z";

/** A wall with an ogee arch cut out of it. */
function OgeeWall({ half, top, width, fill, trim, children }: WallProps) {
  const arch = `M${-half} 470V${top + 150}C${-half} ${top + 70} ${-half * 0.35} ${top + 62} 0 ${top}C${half * 0.35} ${top + 62} ${half} ${top + 70} ${half} ${top + 150}V470`;
  return (
    <>
      <path d={`M${-width} ${top - 16}H${width}V470H${-width}Z${arch}Z`} fill={fill} fill-rule="evenodd" />
      {range(Math.floor(width / 20)).map((i) => <path d={`M${-width + i * 40} ${top - 15}V${top - 30}L${-width + 20 + i * 40} ${top - 48}L${-width + 40 + i * 40} ${top - 30}V${top - 15}Z`} fill={fill} />)}
      <path d={arch} fill="none" stroke={trim} stroke-width="6" />
      {children}
    </>
  );
}

function Minaret() {
  return (
    <>
      <rect x="-11" y="-190" width="22" height="190" fill="#3f63a0" />
      <path d="M-18-150H18V-140H-18ZM-15-194H15V-186H-15Z" fill="#e0b354" />
      <path d="M-11-194C-11-212 0-216 0-234C0-216 11-212 11-194Z" fill="#e0b354" />
    </>
  );
}

/** Arab world: a mosque seen through ogee arches on a crescent night. */
export const arab: Sheet[] = [
  {
    depth: 0,
    art: (
      <>
        <path d="M46 84A62 62 0 1 0 46 190A50 50 0 1 1 46 84Z" fill="#f6d98a" transform="translate(-10 14)" />
        {[[-96, 120, 0.8], [90, 96, 0.7], [104, 200, 0.5], [-80, 220, 0.5], [60, 250, 0.4], [-120, 60, 0.6]].map(([x = 0, y = 0, s = 1]) => <At x={x} y={y} s={s}><path d={STAR8} fill="#fff3cf" /></At>)}
      </>
    ),
  },
  {
    depth: 1,
    art: (
      <>
        <path d="M-74 460V352C-104 312-46 282 0 236C46 282 104 312 74 352V460Z" fill="#5b82c2" />
        <path d="M-78 350H78V362H-78Z" fill="#e0b354" />
        <path d="M-2 236V214H2V236Z" fill="#e0b354" />
        <Both><path d="M74 460V392C66 372 84 362 98 346C112 362 130 372 122 392V460Z" fill="#4a70b0" /><At x={142} y={460}><Minaret /></At></Both>
        <path d="M-20 460V404C-20 388 0 384 0 374C0 384 20 388 20 404V460Z" fill="#f6d98a" />
        <Both>{[40, 62].map((x) => <path d={`M${x - 7} 412V392C${x - 7} 384 ${x} 382 ${x} 378C${x} 382 ${x + 7} 384 ${x + 7} 392V412Z`} fill="#f6d98a" />)}</Both>
      </>
    ),
  },
  { depth: 2, art: <OgeeWall half={150} top={92} width={360} fill="#24487f" trim="#e0b354" /> },
  {
    depth: 4,
    art: (
      <OgeeWall half={188} top={48} width={300} fill="#1b3560" trim="#e0b354">
        <Both>
          {range(4).map((row) => (
            <At x={244} y={110 + row * 96} s={3}><path d={STAR8} fill="none" stroke="#3f63a0" stroke-width="1.4" /><path d={STAR8} fill="#e0b354" transform="scale(.38)" /></At>
          ))}
        </Both>
      </OgeeWall>
    ),
  },
  { depth: 5, art: <><Ground y={446} fill="#e0b354" /><Ground y={454} fill="#10203f" />{range(49).map((i) => <At x={(i - 24) * 60} y={478} s={1.5}><path d={STAR8} fill="#e0b354" /><circle r="3" fill="#10203f" /></At>)}</> },
];
