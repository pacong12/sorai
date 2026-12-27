import { loadScript } from "./lazy";

/** How long the guest has to hold on, and how fast the flames come back after letting go. */
const BLOW_MS = 1300;
const RECOVER_MS = 500;
/** A stroke this long cuts the cake. */
const CUT_PX = 60;
const OPEN_MS = 1500;
const DEMO_WAIT_MS = 700;

type Opening = { calm: boolean; celebrate: () => void; hide: () => void; show: () => void };

/** T-110: hold to blow the candles out, then stroke or tap to cut the cake. The button does both with the keyboard too. */
export function setupCake({ calm, celebrate, hide, show }: Opening, isOpenAlready: boolean): void {
  const stage = document.querySelector<HTMLElement>("[data-cake]");
  const button = stage?.querySelector<HTMLButtonElement>("[data-opener]");
  const hint = stage?.querySelector<HTMLElement>("[data-cake-hint]");
  if (!stage || !button || !hint) return;
  if (stage.dataset.cake === "open" || isOpenAlready) {
    stage.dataset.cake = "open";
    return;
  }
  hide();
  let blown = 0;
  let isHeld = false;
  let last = 0;
  /** What the cake was when the finger came down, so the press that blows it out does not cut it as well. */
  let pressed = stage.dataset.cake;
  let from: { x: number; y: number } | undefined;

  const blowOut = () => {
    if (stage.dataset.cake !== "lit") return;
    stage.dataset.cake = "out";
    hint.textContent = "";
    button.textContent = button.dataset.cut ?? "";
    if (!calm) void loadScript<typeof import("./confetti")>("confetti.js").then((confetti) => confetti.celebrate(), () => undefined);
  };
  const cut = () => {
    if (stage.dataset.cake !== "out") return;
    stage.dataset.cake = "cut";
    celebrate();
    window.setTimeout(
      () => {
        stage.dataset.cake = "open";
        show();
      },
      calm ? 0 : OPEN_MS,
    );
  };

  const frame = (now: number) => {
    const passed = now - last;
    last = now;
    blown = Math.min(1, Math.max(0, blown + (isHeld ? passed / BLOW_MS : -passed / RECOVER_MS)));
    stage.style.setProperty("--blow", blown.toFixed(3));
    if (blown >= 1) return blowOut();
    if (isHeld || blown > 0) window.requestAnimationFrame(frame);
  };
  const release = () => {
    if (isHeld && blown < 1) hint.textContent = hint.dataset.keep ?? "";
    isHeld = false;
    from = undefined;
  };
  stage.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    pressed = stage.dataset.cake;
    if (pressed === "out") from = { x: event.clientX, y: event.clientY };
    if (pressed !== "lit") return;
    const isResting = blown === 0;
    isHeld = true;
    if (!isResting) return;
    last = performance.now();
    window.requestAnimationFrame(frame);
  });
  window.addEventListener("pointermove", (event) => {
    if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) > CUT_PX) cut();
  });
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  // A long press would open the menu of the browser.
  stage.addEventListener("contextmenu", (event) => {
    if (stage.dataset.cake !== "open") event.preventDefault();
  });
  button.addEventListener("click", (event) => {
    // The keyboard and screen readers do not hold.
    if (event.detail === 0) {
      if (stage.dataset.cake === "out") return cut();
      blowOut();
      // The demo in the catalog clicks once and wants to see all of it.
      if (!event.isTrusted) window.setTimeout(cut, DEMO_WAIT_MS);
      return;
    }
    if (pressed === "out") cut();
  });
}
