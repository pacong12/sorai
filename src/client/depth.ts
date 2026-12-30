/** T-132: depth on what the guest opens. The cover, the envelope and the cake follow the pointer, a finger or the way the phone is held; For a drawn sheet src/domain/design/style.ts turns that into motion. Without this script everything lies still. Only what moves carries data-depth: on a whole stage, each step would work out the drawing behind it again. */
const SETTLED = 0.002;
/** Each frame goes this part of the way, so nothing jerks. */
const EASE = 0.09;
/** Leaning a phone this many degrees goes all the way. */
const LEAN = 22;

/** One thing is turned directly: a variable would have the browser work out everything in it again, ten times as slow on a drawing. */
const degrees = (value: number) => `${value.toFixed(2)}deg`;
const TURNS: Record<string, (x: number, y: number) => string> = {
  envelope: (x, y) => `rotateX(${degrees(y * -16)}) rotateY(${degrees(x * 20)})`,
  // It lies on the paper, so it goes a little further than the paper does.
  seal: (x, y) => `translate(calc(-50% + ${(x * 0.35).toFixed(3)}rem), calc(-50% + ${(y * 0.35).toFixed(3)}rem))`,
  cake: (x, y) => `perspective(60rem) rotateX(${degrees(y * -8)}) rotateY(${degrees(x * 12)})`,
};

const within = (value: number) => Math.min(1, Math.max(-1, value));

export function setupDepth(calm: boolean): void {
  const stages = [...document.querySelectorAll<HTMLElement | SVGElement>("[data-depth]")];
  if (calm || stages.length === 0) return;
  /** Where each is on the page, written down once: reading it in every frame would work out the whole page twice. */
  const seen = new Map<HTMLElement | SVGElement, { top: number; height: number }>();
  const target = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  let frame = 0;
  // Asking the window in every step would have it work out first what a theme has just moved.
  const view = { width: 1, height: 1, scrolled: 0 };
  const measure = () => Object.assign(view, { width: window.innerWidth, height: window.innerHeight, scrolled: window.scrollY });
  measure();
  window.addEventListener("resize", measure, { passive: true });

  const draw = () => {
    frame = 0;
    now.x += (target.x - now.x) * EASE;
    now.y += (target.y - now.y) * EASE;
    const isSettled = Math.abs(target.x - now.x) < SETTLED && Math.abs(target.y - now.y) < SETTLED;
    if (isSettled) Object.assign(now, target);
    for (const [stage, { top, height }] of seen) {
      const turned = TURNS[stage.dataset.depth ?? ""];
      if (turned) {
        stage.style.transform = turned(now.x, now.y);
        continue;
      }
      stage.style.setProperty("--lean-x", now.x.toFixed(3));
      stage.style.setProperty("--lean-y", now.y.toFixed(3));
      if (stage.dataset.depth === "scroll") stage.style.setProperty("--gone", Math.min(1, Math.max(0, (view.scrolled - top) / Math.max(1, height))).toFixed(3));
    }
    if (!isSettled) request();
  };
  const request = () => {
    frame ||= window.requestAnimationFrame(draw);
  };
  const lean = (x: number, y: number) => {
    target.x = within(x);
    target.y = within(y);
    if (seen.size > 0) request();
  };

  // What is off the screen costs nothing.
  const watcher = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target: stage, boundingClientRect: { top, height } } of entries) {
      if (!(stage instanceof HTMLElement || stage instanceof SVGElement)) continue;
      if (isIntersecting) seen.set(stage, { top: top + window.scrollY, height });
      else seen.delete(stage);
    }
    if (seen.size > 0) request();
  });
  for (const stage of stages) watcher.observe(stage);

  window.addEventListener("scroll", () => {
    view.scrolled = window.scrollY;
    if (seen.size > 0) request();
  }, { passive: true });
  window.addEventListener("pointermove", ({ clientX, clientY }) => lean((clientX / view.width) * 2 - 1, (clientY / view.height) * 2 - 1), { passive: true });
  const rest = ({ pointerType }: PointerEvent) => pointerType !== "mouse" && lean(0, 0);
  window.addEventListener("pointerup", rest);
  window.addEventListener("pointercancel", rest);
  document.documentElement.addEventListener("pointerleave", () => lean(0, 0));

  // An iPhone would ask the guest for permission first, which an invitation should not do.
  if (typeof DeviceOrientationEvent === "undefined" || "requestPermission" in DeviceOrientationEvent) return;
  let held: { beta: number; gamma: number } | undefined;
  window.addEventListener("deviceorientation", ({ beta, gamma }) => {
    if (beta === null || gamma === null) return;
    // How somebody holds a phone is level for them, also after they sit up.
    held ??= { beta, gamma };
    held.beta += (beta - held.beta) * 0.01;
    held.gamma += (gamma - held.gamma) * 0.01;
    lean((gamma - held.gamma) / LEAN, (beta - held.beta) / LEAN);
  });
}
