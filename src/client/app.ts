import { inView, stagger } from "motion";
import { animate } from "motion/mini";
import { setupFormats } from "./formats";
import { setupGallery } from "./gallery";
import { setupJoy } from "./joy";
import { setupPopUp } from "./popup";
import { setupPhotoViewer } from "./photo-viewer";
import { setupTour } from "./tour";
import { setupVenueMaps } from "./venue-map";
import { setupPlayers } from "./player";
import { setupVideo } from "./video";
import { setupVoiceFields } from "./voice-field";
import { countdownParts, type CountdownParts } from "../domain/countdown";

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
    button.textContent = button.dataset.copied ?? value;
    if (!prefersReducedMotion()) animate(button, { scale: [1, 1.08, 1] }, { duration: 0.3 });
    window.setTimeout(() => {
      button.textContent = original;
    }, COPY_RESET_MS);
  });
}

/** Seconds until a theme with an opening of its own (src/wayang.css) is ready for the names. */
const coverWait = () => Number(getComputedStyle(document.querySelector("main") ?? document.body).getPropertyValue("--cover-wait")) || 0;

function animateCover(): void {
  const items = document.querySelectorAll<HTMLElement>("[data-cover] > *");
  if (items.length === 0) return;
  animate(items, { opacity: [0, 1], transform: ["translateY(24px)", "none"] }, { duration: 0.8, delay: stagger(0.15, { startDelay: coverWait() }), ease: EASE_OUT });
}

/** Content stays visible without JS; it is only hidden right before Motion takes over. */
function revealOnScroll(): void {
  const blocks = document.querySelectorAll<HTMLElement>("[data-reveal]");
  for (const block of blocks) block.style.opacity = "0";
  inView(
    blocks,
    (element) => {
      element.toggleAttribute("data-seen", true);
      animate(element, { opacity: [0, 1], transform: ["translateY(32px)", "none"] }, { duration: 0.7, ease: EASE_OUT });
    },
    { amount: 0.2 },
  );
}

const COUNTDOWN_UNITS: readonly string[] = ["days", "hours", "minutes", "seconds"] satisfies (keyof CountdownParts)[];
const isCountdownUnit = (value: string | undefined): value is keyof CountdownParts => value !== undefined && COUNTDOWN_UNITS.includes(value);

const OPEN_WAIT_MS = 1000;
const ASK_AGAIN_MS = 15_000;

/** One voice or song at a time. */
function setupAudio(): void {
  document.addEventListener("play", ({ target }) => {
    for (const audio of document.querySelectorAll("audio")) if (audio !== target) audio.pause();
  }, true);
}

/** Fills the daisyUI countdown; it stays hidden when the event has passed. */
function setupCountdowns(): void {
  for (const root of document.querySelectorAll<HTMLElement>("[data-countdown]")) {
    const target = Date.parse(root.dataset.countdown ?? "");
    if (Number.isNaN(target)) continue;
    // Our clock may be a little ahead of the server's; then the card is not open yet, and we ask again.
    const openPage = (wait: number) => window.setTimeout(() => window.location.reload(), wait);
    let timer = 0;
    const tick = () => {
      const parts = countdownParts(target, Date.now());
      if (!parts) {
        root.hidden = true;
        window.clearInterval(timer);
        if ("opensPage" in root.dataset) openPage(timer ? OPEN_WAIT_MS : ASK_AGAIN_MS);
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
    if (tick()) timer = window.setInterval(tick, 1000);
  }
}

const MAX_TURN = 9;
const MAX_LEAN = 5;

/** A pop-up scene follows the pointer, and leans back while it scrolls away. */
function setupScenes(): void {
  const scenes = document.querySelectorAll<HTMLElement>('[data-scene="3d"] > .scene-world');
  if (scenes.length === 0) return;
  let before = "";
  const set = (x: number, y: number) => {
    const tilt = `rotateX(${x}deg) rotateY(${y}deg)`;
    if (tilt === before) return;
    before = tilt;
    // Not as a variable: every line of the drawing would inherit it, and be styled again at every step.
    for (const scene of scenes) scene.style.transform = tilt;
  };
  let turn = -MAX_TURN / 2;
  // Asked for in every step, the browser would first work out what the step before it moved.
  let [width, height, scrolled] = [window.innerWidth, window.innerHeight, window.scrollY];
  const isTouch = window.matchMedia("(pointer: coarse)");
  window.addEventListener("resize", () => {
    [width, height] = [window.innerWidth, window.innerHeight];
  }, { passive: true });
  const lean = () => -MAX_LEAN * Math.min(1, scrolled / height);
  set(0, turn);
  window.addEventListener("pointermove", (event) => {
    turn = MAX_TURN * ((event.clientX / width) * 2 - 1);
    set(lean(), turn);
  }, { passive: true });
  // On a phone the scroll position is the only thing that moves.
  window.addEventListener("scroll", () => {
    scrolled = window.scrollY;
    const progress = Math.min(1, scrolled / height);
    if (isTouch.matches) turn = -MAX_TURN / 2 + progress * MAX_TURN * 1.5;
    set(lean(), turn);
  }, { passive: true });
}

setupCopyButtons();
setupCountdowns();
// Ahead of the formats: whoever opens a card before its picture is there waits for it.
if (!prefersReducedMotion()) setupPopUp();
setupFormats(prefersReducedMotion());
if (!prefersReducedMotion()) setupTour();
setupGallery(prefersReducedMotion());
setupVideo();
setupAudio();
setupPlayers();
setupVoiceFields();
setupPhotoViewer(prefersReducedMotion());
setupVenueMaps();
setupJoy(prefersReducedMotion());
if (!prefersReducedMotion()) {
  animateCover();
  revealOnScroll();
  setupScenes();
}
