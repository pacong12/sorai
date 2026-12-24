import { inView, stagger } from "motion";
import { animate } from "motion/mini";
import { countdownParts, type CountdownParts } from "../domain/countdown";

const COPIED_LABEL = "Tersalin";
const COPY_RESET_MS = 1500;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function setupCopyButtons(): void {
  document.addEventListener("click", async (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>("button[data-copy]");
    const value = button?.dataset.copy;
    if (!button || !value) return;
    await navigator.clipboard.writeText(value);
    const original = button.textContent;
    button.textContent = COPIED_LABEL;
    if (!prefersReducedMotion()) animate(button, { scale: [1, 1.08, 1] }, { duration: 0.3 });
    window.setTimeout(() => {
      button.textContent = original;
    }, COPY_RESET_MS);
  });
}

function animateCover(): void {
  const items = document.querySelectorAll<HTMLElement>("[data-cover] > *");
  if (items.length === 0) return;
  animate(items, { opacity: [0, 1], transform: ["translateY(24px)", "none"] }, { duration: 0.8, delay: stagger(0.15), ease: EASE_OUT });
}

/** Content stays visible without JS; it is only hidden right before Motion takes over. */
function revealOnScroll(): void {
  const blocks = document.querySelectorAll<HTMLElement>("[data-reveal]");
  for (const block of blocks) block.style.opacity = "0";
  inView(
    blocks,
    (element) => {
      animate(element, { opacity: [0, 1], transform: ["translateY(32px)", "none"] }, { duration: 0.7, ease: EASE_OUT });
    },
    { amount: 0.2 },
  );
}

const COUNTDOWN_UNITS: readonly string[] = ["days", "hours", "minutes", "seconds"] satisfies (keyof CountdownParts)[];
const isCountdownUnit = (value: string | undefined): value is keyof CountdownParts => value !== undefined && COUNTDOWN_UNITS.includes(value);

/** Fills the daisyUI countdown; it stays hidden when the event has passed. */
function setupCountdowns(): void {
  for (const root of document.querySelectorAll<HTMLElement>("[data-countdown]")) {
    const target = Date.parse(root.dataset.countdown ?? "");
    if (Number.isNaN(target)) continue;
    const tick = () => {
      const parts = countdownParts(target, Date.now());
      if (!parts) {
        root.hidden = true;
        return false;
      }
      for (const digit of root.querySelectorAll<HTMLElement>("[data-unit]")) {
        const unit = digit.dataset.unit;
        if (!isCountdownUnit(unit)) continue;
        const value = parts[unit];
        digit.style.setProperty("--value", String(value));
        digit.textContent = String(value);
        digit.setAttribute("aria-label", String(value));
      }
      root.hidden = false;
      return true;
    };
    if (tick()) window.setInterval(tick, 1000);
  }
}

setupCopyButtons();
setupCountdowns();
if (!prefersReducedMotion()) {
  animateCover();
  revealOnScroll();
}
