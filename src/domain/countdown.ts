export type CountdownParts = { days: number; hours: number; minutes: number; seconds: number };

const SECOND_MS = 1000;

/** null once the target has passed. Shared by the server render and the browser script. */
export function countdownParts(targetMs: number, nowMs: number): CountdownParts | null {
  const left = Math.floor((targetMs - nowMs) / SECOND_MS);
  if (left <= 0) return null;
  return {
    days: Math.floor(left / 86_400),
    hours: Math.floor((left % 86_400) / 3_600),
    minutes: Math.floor((left % 3_600) / 60),
    seconds: left % 60,
  };
}
