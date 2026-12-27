import type { Child } from "hono/jsx";

export const INK = "#2a1d1a";
const FACE = <><path d="M-6-1q2.4-2.6 4.8 0M1.6-1q2.4-2.6 4.8 0" fill="none" stroke={INK} stroke-width="1.7" stroke-linecap="round" /><path d="M-3.4 5.4Q0 8.6 3.4 5.4" fill="none" stroke="#a83f45" stroke-width="1.9" stroke-linecap="round" /><circle cx="-8" cy="4" r="2.3" fill="#e88a78" opacity=".7" /><circle cx="8" cy="4" r="2.3" fill="#e88a78" opacity=".7" /></>;

type PersonProps = { /** The upper garment. */ coat: string; /** The woven cloth from the waist down. */ cloth: string; trim: string; /** A long dress instead of trousers under a hip cloth. */ gown?: boolean; /** In front of the body. */ over?: Child; /** On the head, whose middle is at 0,0 and radius 13. */ hat: Child; arms?: "folded" | "open" };
/** Someone in their finest clothes; feet at 0,0 and about 132 high without the hat. */
export function Person({ coat, cloth, trim, gown = false, over, hat, arms = "folded" }: PersonProps) {
  return (
    <>
      <path d="M-14-5H-2V1H-18ZM2-5H14L18 1H2Z" fill={INK} />
      {gown ? <path d="M-15-66H15L22-4H-22Z" fill={cloth} /> : <><path d="M-14-46H-2V-4H-15ZM2-46H14L15-4H2Z" fill={coat} /><path d="M-17-66H17L19-28H-19Z" fill={cloth} /></>}
      <path d={gown ? "M-21-13H21M-19-30H19M-17-47H17" : "M-18-33H18M-18-44H18"} stroke={trim} stroke-width="2.6" stroke-dasharray="4 3" />
      <path d="M-17-98Q0-106 17-98L18-58H-18Z" fill={coat} /><path d="M0-101V-60" stroke={trim} stroke-width="2.4" /><path d="M-18-59H18" stroke={trim} stroke-width="4.6" />
      {over}
      {arms === "folded" ? <><path d="M-16-94L-26-72L-6-66M16-94L26-72L6-66" fill="none" stroke={coat} stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round" /><path d="M-9-66.5H-12M9-66.5H12" stroke={trim} stroke-width="10.5" /><circle cx="-4" cy="-66" r="4.8" fill="#e2ab82" /><circle cx="4" cy="-66" r="4.8" fill="#e2ab82" /></> : <><path d="M-16-94L-36-84L-42-104M16-94L36-84L42-104" fill="none" stroke={coat} stroke-width="10" stroke-linecap="round" stroke-linejoin="round" /><circle cx="-42" cy="-111" r="5" fill="#e2ab82" /><circle cx="42" cy="-111" r="5" fill="#e2ab82" /></>}
      <rect x="-4.5" y="-106" width="9" height="9" fill="#cf946b" /><g transform="translate(0 -116)"><g class="folk-nod"><circle r="13" fill="#e8b48c" />{hat}<g transform="translate(0 1)">{FACE}</g></g></g>
    </>
  );
}
