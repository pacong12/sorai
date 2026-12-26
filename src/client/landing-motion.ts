import { animate } from "motion/mini";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const NAME_INTERVAL_MS = 2600;

function isNameList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

/** The cards start as one stack behind the front card, then open into a fan. Tilt and offset live in CSS. */
function openFan(): void {
  const fan = document.querySelector<HTMLElement>("[data-fan]");
  if (!fan) return;
  const center = fan.getBoundingClientRect().left + fan.offsetWidth / 2;
  fan.querySelectorAll<HTMLElement>("[data-card]:not([data-phone])").forEach((card) => {
    const box = card.getBoundingClientRect();
    if (box.width === 0) return;
    const toCenter = Math.round(center - (box.left + box.width / 2));
    animate(card, { transform: [`translateX(${toCenter}px)`, "translateX(0px)"] }, { duration: 1.1, delay: 0.25, ease: EASE_OUT });
  });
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

/** The small scenes run only while they are on the screen. */
function playScenes(): void {
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) target.toggleAttribute("data-playing", isIntersecting);
  }, { threshold: 0.3 });
  for (const scene of document.querySelectorAll("[data-mini]")) watcher.observe(scene);
}

export function startLandingMotion(): void {
  playScenes();
  openFan();
  cycleGuestNames();
}
