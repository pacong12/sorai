import type { Child } from "hono/jsx";
import { At, range } from "./kit";

/** Leather puppets, about 250 high, feet at 0,0 and facing right. Every joint turns around its own 0,0, so src/wayang.css can move them. */

const DARK = "#2b120a";
const GOLD = "#e5a93c";
const PALE = "#f7dc97";
const RED = "#a3281f";

type ArmProps = { skin: string; upper: number; fore: number; isBack?: boolean };

/** Hangs straight down from the shoulder; negative angles reach forward. */
function Arm({ skin, upper, fore, isBack = false }: ArmProps) {
  return (
    <g class={isBack ? "wayang-arm wayang-arm-back" : "wayang-arm"} transform={`rotate(${upper})`}>
      <path d="M-7-4C-9 20-6 40-4 54H5C7 38 9 18 7-4C4-9-4-9-7-4Z" fill={skin} stroke={DARK} stroke-width="1.5" />
      <path d="M-8 14H8M-8 20H8" stroke={GOLD} stroke-width="4" />
      <path d="M-8 17H8" stroke={RED} stroke-width="2" />
      <At x={0} y={52}>
        <g class="wayang-fore" transform={`rotate(${fore})`}>
          <path d="M-5-3C-7 16-5 34-3 46C-7 54-6 62-2 68C0 74 1 80 0 86C4 80 5 72 4 66L12 74C11 64 8 54 4 46C6 32 7 14 5-3C2-7-2-7-5-3Z" fill={skin} stroke={DARK} stroke-width="1.5" />
          <path d="M-6 34H6M-6 40H6" stroke={GOLD} stroke-width="4" />
        </g>
      </At>
    </g>
  );
}

/** The horn handle that is stuck in the banana trunk. */
const Handle = () => <path d="M-2-60L-1 34H3L4-60Z" fill="#c5862a" />;

/** Openwork: a row of punched dots. */
const Dots = ({ points }: { points: readonly (readonly [number, number])[] }) => (
  <>{points.map(([x, y]) => <circle cx={x} cy={y} r="2.4" fill={GOLD} />)}</>
);

function Knight() {
  return (
    <>
      <Handle />
      <At x={-28} y={-166}><Arm skin={PALE} upper={24} fore={-20} isBack /></At>
      {/* The end of the cloth, swept up behind him */}
      <path d="M-22-96C-58-100-82-76-78-44C-76-26-60-18-50-28C-60-30-64-44-56-56C-50-64-38-66-28-62Z" fill={RED} stroke={GOLD} stroke-width="3" />
      <path d="M-24-60L-46-8L-26-6C-18-6-14 0-14 0H-56C-60-4-60-8-56-12L-46-58Z" fill={PALE} stroke={DARK} stroke-width="1.5" />
      <path d="M2-58L24-10L42-8C50-8 54 0 54 0H16C12-2 10-6 10-10L-20-54Z" fill={PALE} stroke={DARK} stroke-width="1.5" />
      <path d="M-52-20L-36-16M8-20L24-24" stroke={GOLD} stroke-width="5" />
      <path d="M-20-116H12C34-96 40-66 34-42L14-54L0-34L-18-52L-46-32C-46-64-40-96-20-116Z" fill={DARK} stroke={GOLD} stroke-width="3" />
      <path d="M-4-112C4-90 6-62 0-40C-8-62-10-88-4-112Z" fill={RED} stroke={GOLD} stroke-width="2" />
      <Dots points={[[-24, -92], [-32, -72], [-36, -52], [-18, -72], [18, -92], [24, -74], [26, -56], [14, -70]]} />
      <path d="M-40-172C-24-184 18-184 34-168C28-146 14-132 12-112H-20C-20-134-38-150-40-172Z" fill={PALE} stroke={DARK} stroke-width="1.5" />
      <path d="M-28-176C-18-150 14-150 24-174C10-164-14-164-28-176Z" fill={GOLD} stroke={RED} stroke-width="2" />
      <path d="M-22-120H14V-110H-22Z" fill={GOLD} />
      <path d="M-12-194L8-190L4-170H-14Z" fill={PALE} />
      <path d="M-18-206C-20-226-6-236 10-233C19-231 23-225 25-218L41-203C37-200 33-200 29-200C31-196 30-194 27-192C28-189 26-187 23-187C22-181 16-178 8-180C0-182-6-186-10-188Z" fill={PALE} stroke={DARK} stroke-width="1.5" stroke-linejoin="round" />
      <path d="M2-220Q13-226 23-219" fill="none" stroke={DARK} stroke-width="2" stroke-linecap="round" />
      <path d="M4-212Q14-218 24-210Q14-209 4-212Z" fill={DARK} />
      <path d="M19-193Q24-192 28-195" fill="none" stroke={RED} stroke-width="2.6" stroke-linecap="round" />
      {/* The hair, curled up like a lobster's claw */}
      <path d="M12-232C-4-242-20-230-18-206C-20-194-26-190-32-192C-52-198-56-232-40-250C-24-266 6-264 12-248C4-254-12-252-18-244C-14-248 2-244 12-232Z" fill={DARK} stroke={GOLD} stroke-width="3" />
      <Dots points={[[-38, -212], [-40, -228], [-30, -242], [-12, -254]]} />
      <path d="M-20-214C-10-212-8-202-14-194C-22-196-24-206-20-214Z" fill={GOLD} stroke={RED} stroke-width="2" />
      <At x={26} y={-164}><Arm skin={PALE} upper={-38} fore={-52} /></At>
    </>
  );
}

function Princess() {
  return (
    <>
      <Handle />
      <At x={-20} y={-150}><Arm skin={PALE} upper={16} fore={-24} isBack /></At>
      <path d="M-18-108H12C24-70 24-30 34-4L46 0H-24C-44 0-74-2-92 8C-78-18-46-14-38-36C-32-60-30-88-18-108Z" fill={RED} stroke={GOLD} stroke-width="3" />
      <path d="M-4-106C6-70 6-34 12-4H-4C-6-36-12-72-14-106Z" fill={DARK} stroke={GOLD} stroke-width="2" />
      <Dots points={[[-24, -78], [-28, -54], [-34, -30], [-20, -40], [14, -76], [18, -50], [24, -22], [-54, -12], [-18, -16]]} />
      <path d="M-28-156C-16-164 12-164 22-152C20-134 10-122 12-104H-18C-16-124-28-138-28-156Z" fill={PALE} stroke={DARK} stroke-width="1.5" />
      <path d="M-27-148C-12-138 10-138 21-146C18-130 10-120 12-104H-18C-17-120-26-134-27-148Z" fill={DARK} stroke={GOLD} stroke-width="2" />
      {/* Her shawl */}
      <path d="M-26-152C-48-130-54-96-46-62L-34-66C-40-94-34-124-16-140Z" fill={GOLD} stroke={RED} stroke-width="2" />
      <path d="M-10-176L6-172L4-154H-10Z" fill={PALE} />
      <path d="M-16-188C-18-206-4-216 8-212C16-209 20-203 21-196L35-180C31-178 28-178 24-179C26-175 24-173 21-172C21-169 19-167 16-168C13-163 7-162 0-165C-5-167-8-170-10-172Z" fill={PALE} stroke={DARK} stroke-width="1.5" stroke-linejoin="round" />
      <path d="M1-200Q11-205 20-197" fill="none" stroke={DARK} stroke-width="1.8" stroke-linecap="round" />
      <path d="M2-192Q11-196 20-187Q10-187 2-192Z" fill={DARK} />
      <path d="M14-174Q18-172 22-175" fill="none" stroke={RED} stroke-width="2.6" stroke-linecap="round" />
      <path d="M12-211C0-226-24-222-24-204C-42-212-58-196-50-180C-44-168-24-168-18-180C-12-190-6-204 12-211Z" fill={DARK} stroke={GOLD} stroke-width="3" />
      <path d="M8-214C4-232-10-240-20-238C-14-232-14-222-18-214Z" fill={GOLD} stroke={RED} stroke-width="2" />
      {range(4).map((i) => <circle cx={-50 + i * 3} cy={-172 + i * 12} r="5" fill={i % 2 ? PALE : "#fff6de"} stroke={GOLD} />)}
      <At x={16} y={-148}><Arm skin={PALE} upper={-30} fore={-70} /></At>
    </>
  );
}

/** Semar and his sons: the round clowns everyone waits for. */
function Clown({ cloth, tuft }: { cloth: string; tuft: Child }) {
  return (
    <>
      <Handle />
      <At x={-34} y={-128}><Arm skin="#4a2415" upper={38} fore={-30} isBack /></At>
      <path d="M-34-44L-40-10L-18-8L-12 0H-52C-58-6-56-10-54-14L-56-44ZM8-44L14-10L36-8L42 0H4C-2-4-2-8-2-12L-14-44Z" fill="#4a2415" stroke={GOLD} stroke-width="1.5" />
      <path d="M-66-92C-84-70-80-36-54-30H30C50-40 58-66 50-92Z" fill={cloth} stroke={GOLD} stroke-width="3" />
      {range(4).map((i) => <path d={`M${-58 + i * 28}-86L${-38 + i * 28}-34M${-38 + i * 28}-86L${-58 + i * 28}-34`} stroke={GOLD} stroke-width="2" opacity=".8" />)}
      <path d="M-46-138C-70-128-78-104-66-88C-40-78 30-78 56-90C68-110 48-136 14-142Z" fill="#4a2415" stroke={GOLD} stroke-width="2" />
      <circle cx="34" cy="-100" r="3" fill={GOLD} />
      <path d="M-24-140C-8-128 12-130 24-140" fill="none" stroke={GOLD} stroke-width="5" />
      <path d="M-34-164C-38-196-10-210 12-204C28-200 32-190 42-188C52-186 54-176 44-172C50-168 48-162 42-161C40-148 24-138 2-138C-18-138-32-146-34-164Z" fill="#fff0cf" stroke={DARK} stroke-width="2" />
      <path d="M8-188Q18-194 28-186M22-160Q34-152 42-162" fill="none" stroke={DARK} stroke-width="3" stroke-linecap="round" />
      <circle cx="19" cy="-180" r="3.4" fill={DARK} />
      <path d="M-26-168C-16-172-12-160-20-154C-28-154-32-162-26-168Z" fill={GOLD} />
      {tuft}
      <At x={26} y={-128}><Arm skin="#4a2415" upper={-52} fore={-34} /></At>
    </>
  );
}

const Semar = () => <Clown cloth={RED} tuft={<path d="M-10-204C-14-222-2-240 14-236C4-230 4-216 10-204Z" fill={DARK} stroke={GOLD} stroke-width="2" />} />;
const Bagong = () => <Clown cloth="#2f5d4a" tuft={<path d="M-30-176C-36-206-8-222 16-206C4-206-14-200-18-180Z" fill={DARK} stroke={GOLD} stroke-width="2" />} />;

type Couple = "nobles" | "clowns";

/** Two puppets that face each other from both sides of the mountain. */
export function Puppets({ who, x, y, s }: { who: Couple; x: number; y: number; s: number }) {
  const [left, right] = who === "nobles" ? [<Knight />, <Princess />] : [<Semar />, <Bagong />];
  const puppet = (art: Child, side: "left" | "right") => (
    <g transform={side === "left" ? `translate(${-x} ${y}) scale(${s})` : `translate(${x} ${y}) scale(${-s} ${s})`}>
      <g class={`wayang wayang-${side}`}>
        <g class="wayang-body">{art}</g>
      </g>
    </g>
  );
  return (
    <>
      {puppet(left, "left")}
      {puppet(right, "right")}
    </>
  );
}
