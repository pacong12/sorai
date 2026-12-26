import confetti from "canvas-confetti";

const COLORS = ["--color-primary", "--color-secondary", "--color-accent"];
const FRAME_MS = 3000;

/** canvas-confetti reads hex only; the palettes are in any CSS notation. */
function toHex(color: string): string {
  const paper = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!paper) return "#d4a017";
  paper.fillStyle = color;
  paper.fillRect(0, 0, 1, 1);
  return `#${[...paper.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

/** Two bursts from the lower corners, in the colors of the page. */
export function celebrate(): void {
  const palette = getComputedStyle(document.documentElement);
  const colors = COLORS.map((name) => toHex(palette.getPropertyValue(name)));
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "pointer-events-none fixed inset-0 z-50 size-full";
  document.body.append(canvas);
  // A worker would need a blob: script, which the page's CSP does not allow.
  const fire = confetti.create(canvas, { resize: true, useWorker: false });
  for (const [x, angle] of [
    [0, 60],
    [1, 120],
  ] as const)
    void fire({ particleCount: 70, spread: 60, startVelocity: 55, angle, origin: { x, y: 0.85 }, colors, disableForReducedMotion: true });
  window.setTimeout(() => canvas.remove(), FRAME_MS * 2);
}
