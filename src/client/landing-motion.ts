import { inView, stagger } from "motion";
import { animate } from "motion/mini";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const NAME_INTERVAL_MS = 2600;

function isNameList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

/** One orchestrated entrance: headline lines, then the phone rising into place. */
function enterHero(): void {
  const copy = document.querySelectorAll<HTMLElement>("[data-hero-copy] > *");
  animate(copy, { opacity: [0, 1], transform: ["translateY(28px)", "none"] }, { duration: 0.9, delay: stagger(0.12), ease: EASE_OUT });
  const phone = document.querySelector<HTMLElement>("[data-phone]");
  if (phone) {
    animate(phone, { opacity: [0, 1], transform: ["translateY(64px) rotate(4deg)", "rotate(-2deg)"] }, { duration: 1.2, delay: 0.35, ease: EASE_OUT });
  }
}

/** Shows what a personal link does: the same invitation greets one guest after another. */
function cycleGuestNames(): void {
  const target = document.querySelector<HTMLElement>("[data-guest-name][data-names]");
  if (!target) return;
  const parsed: unknown = JSON.parse(target.dataset.names ?? "[]");
  if (!isNameList(parsed) || parsed.length < 2) return;
  const names = parsed;
  let index = 0;
  window.setInterval(async () => {
    if (document.hidden) return;
    await animate(target, { opacity: [1, 0], transform: ["none", "translateY(-10px)"] }, { duration: 0.3 });
    index = (index + 1) % names.length;
    target.textContent = names[index] ?? "";
    await animate(target, { opacity: [0, 1], transform: ["translateY(10px)", "none"] }, { duration: 0.45, ease: EASE_OUT });
  }, NAME_INTERVAL_MS);
}

/** The wall deals its cards in once when it scrolls into view; content stays visible without JS. */
function dealWall(): void {
  const wall = document.querySelector<HTMLElement>("[data-wall]");
  if (!wall) return;
  const cards = wall.querySelectorAll<HTMLElement>(":scope > li");
  for (const card of cards) card.style.opacity = "0";
  inView(
    wall,
    () => {
      animate(cards, { opacity: [0, 1], transform: ["translateY(40px) scale(0.96)", "none"] }, { duration: 0.7, delay: stagger(0.08), ease: EASE_OUT });
    },
    { amount: 0.15 },
  );
}

export function startLandingMotion(): void {
  enterHero();
  cycleGuestNames();
  dealWall();
}
