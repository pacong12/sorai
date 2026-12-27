import { countedUp } from "../domain/page-numbers";
import { setupCake } from "./cake";

/** How envelopes, folded cards, stories and books move. Without this script their content is still all there. */
const OPENING_MS = 1300;
const INTERACTIVE = "a, button, input, textarea, select, label, audio";

const isPlainTap = (event: Event) => event.target instanceof Element && !event.target.closest(INTERACTIVE) && !window.getSelection()?.toString();

/** Everything that follows an element on the page. */
function after(element: Element): HTMLElement[] {
  const rest: HTMLElement[] = [];
  for (let next = element.nextElementSibling; next; next = next.nextElementSibling) if (next instanceof HTMLElement) rest.push(next);
  return rest;
}

/** A link straight to a part, or a page that just saved an answer, has nothing left to open. */
const isOpenAlready = () => window.location.hash !== "" || document.querySelector("[data-answered]") !== null;

/** Lets a theme mark the moment the guest opens the page, such as with confetti. */
const celebrate = () => document.querySelector("main")?.toggleAttribute("data-celebrate", true);

/** The long page: there is nothing below the cover to scroll to until the guest opens it. A cover taller than the screen still scrolls to its button. */
function setupCover(calm: boolean): void {
  const cover = document.querySelector<HTMLElement>('[data-format="scroll"] > header');
  const opener = cover?.querySelector<HTMLAnchorElement>(".page-open");
  if (!cover || !opener || isOpenAlready()) return;
  const rest = after(cover);
  for (const part of rest) part.hidden = true;
  // A reload would otherwise jump back to where the guest was.
  window.scrollTo(0, 0);
  opener.addEventListener("click", (event) => {
    event.preventDefault();
    for (const part of rest) part.hidden = false;
    celebrate();
    document.querySelector("#inside")?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  });
}

/** Envelope and folded card: what is inside stays out of reach until the guest opens it. */
function setupOpening(calm: boolean): void {
  const stage = document.querySelector<HTMLElement>("[data-opens]");
  const opener = stage?.querySelector<HTMLAnchorElement>("[data-opener]");
  const inside = document.querySelector<HTMLElement>("#inside");
  if (!stage || !opener || !inside) return;
  const later = document.querySelector<HTMLElement>("[data-opened]");
  const rest = after(stage);
  const show = () => {
    stage.dataset.opens = "open";
    inside.inert = false;
    for (const part of rest) part.hidden = false;
  };
  if (stage.dataset.opens === "open" || isOpenAlready()) return show();
  inside.inert = true;
  for (const part of rest) part.hidden = true;
  opener.addEventListener("click", (event) => {
    event.preventDefault();
    if (stage.dataset.opens === "open") return;
    stage.dataset.opens = "open";
    celebrate();
    window.setTimeout(
      () => {
        show();
        (later ?? stage).scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
      },
      calm ? 0 : OPENING_MS,
    );
  });
}

/** The birthday cake: the card itself comes once the cake is cut. */
function setupBirthday(calm: boolean): void {
  const stage = document.querySelector<HTMLElement>("[data-cake]");
  if (!stage) return;
  const rest = after(stage);
  const setHidden = (hidden: boolean) => {
    for (const part of rest) part.hidden = hidden;
  };
  const show = () => {
    setHidden(false);
    document.querySelector("#inside")?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  };
  setupCake({ calm, celebrate, hide: () => setHidden(true), show }, isOpenAlready());
}

/** The two buttons, the arrow keys and a tap on the page all take the same step. */
function setupSteps(root: HTMLElement, surface: HTMLElement, step: (by: number) => void) {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-step]")];
  const isRtl = document.documentElement.dir === "rtl";
  for (const button of buttons) button.addEventListener("click", () => step(Number(button.dataset.step)));
  root.addEventListener("keydown", (event) => {
    if (event.target instanceof Element && event.target.closest("input, textarea, select, audio")) return;
    const by = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!by) return;
    event.preventDefault();
    step(isRtl ? -by : by);
  });
  surface.addEventListener("click", (event) => {
    if (!isPlainTap(event)) return;
    const box = surface.getBoundingClientRect();
    const isLeft = event.clientX < box.left + box.width / 3;
    step(isLeft === isRtl ? 1 : -1);
  });
  return (index: number, count: number) => {
    for (const button of buttons) button.disabled = Number(button.dataset.step) < 0 ? index === 0 : index === count - 1;
  };
}

const COUNT_MS = 1400;
/** T-118: runs once, the first time the guest gets to it. */
function countUp(number: HTMLElement | null | undefined): void {
  const { count } = number?.dataset ?? {};
  if (!number || !count) return;
  delete number.dataset.count;
  // Screen readers hear the number itself, not the way to it.
  number.ariaLabel = count;
  number.role = "text";
  const start = performance.now();
  const frame = (now: number) => {
    const part = Math.min(1, (now - start) / COUNT_MS);
    number.textContent = countedUp(count, 1 - (1 - part) ** 3);
    if (part < 1) window.requestAnimationFrame(frame);
  };
  window.requestAnimationFrame(frame);
}

function setupStory(calm: boolean): void {
  const story = document.querySelector<HTMLElement>("[data-story]");
  const track = story?.querySelector<HTMLElement>(".story-track");
  if (!story || !track) return;
  const slides = [...track.querySelectorAll<HTMLElement>("[data-slide]")];
  const bars = [...story.querySelectorAll<HTMLAnchorElement>(".story-bars a")];
  let current = 0;
  const go = (index: number, behavior: ScrollBehavior = calm ? "auto" : "smooth") => slides[index]?.scrollIntoView({ behavior, block: "nearest", inline: "start" });
  const setEnds = setupSteps(story, track, (by) => go(current + by));
  const show = (index: number) => {
    current = index;
    slides.forEach((slide, i) => slide.toggleAttribute("data-current", i === index));
    if (!calm) countUp(slides[index]?.querySelector<HTMLElement>("[data-count]"));
    // The browser would start on these only once they slide in, and show an empty frame.
    for (const photo of slides[index + 1]?.querySelectorAll("img") ?? []) photo.loading = "eager";
    bars.forEach((bar, i) => {
      bar.toggleAttribute("data-seen", i <= index);
      if (i === index) bar.setAttribute("aria-current", "step");
      else bar.removeAttribute("aria-current");
    });
    setEnds(index, slides.length);
  };
  bars.forEach((bar, index) =>
    bar.addEventListener("click", (event) => {
      event.preventDefault();
      go(index);
    }),
  );
  const watcher = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting && entry.target instanceof HTMLElement) show(slides.indexOf(entry.target));
    },
    { root: track, threshold: 0.6 },
  );
  for (const slide of slides) watcher.observe(slide);
  story.dataset.live = "";
  show(0);
  const target = window.location.hash.slice(1) || story.dataset.story;
  const start = target ? slides.findIndex((slide) => slide.id === target || slide.querySelector(`#${CSS.escape(target)}`)) : -1;
  if (start > 0) go(start, "auto");
}

/** A drawn card of several sheets: buttons beside the swiping, and each sheet moves when it comes up. */
function setupSheets(calm: boolean): void {
  const root = document.querySelector<HTMLElement>("[data-sheets]");
  const track = root?.querySelector<HTMLElement>(".sheets-track");
  const count = root?.querySelector<HTMLElement>("[data-sheet-count]");
  if (!root || !track) return;
  const sheets = [...track.querySelectorAll<HTMLElement>("[data-sheet]")];
  let current = 0;
  const setEnds = setupSteps(root, track, (by) => sheets[current + by]?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "nearest", inline: "center" }));
  const show = (index: number) => {
    current = index;
    if (count) count.textContent = `${index + 1} / ${sheets.length}`;
    setEnds(index, sheets.length);
  };
  const drawingOf = (sheet: Element) => sheet.querySelector<HTMLElement>(".dz");
  // Its elements wait for the guest, or they would have moved before anybody saw it.
  if (!calm) for (const sheet of sheets.slice(1)) drawingOf(sheet)?.toggleAttribute("data-waiting", true);
  const starts = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        drawingOf(target)?.removeAttribute("data-waiting");
        starts.unobserve(target);
      }
    },
    { root: track, threshold: 0.4 },
  );
  const turns = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) if (isIntersecting && target instanceof HTMLElement) show(sheets.indexOf(target));
    },
    { root: track, threshold: 0.6 },
  );
  for (const sheet of sheets) {
    starts.observe(sheet);
    turns.observe(sheet);
  }
  root.dataset.live = "";
  show(0);
}

function setupBook(): void {
  const book = document.querySelector<HTMLElement>("[data-book]");
  if (!book) return;
  const pages = [...book.querySelectorAll<HTMLElement>(".book-page")];
  const stage = book.parentElement ?? book;
  const last = pages.length - 1;
  const step = (by: number) => show(Math.min(last, Math.max(0, current + by)));
  const setEnds = setupSteps(stage, book, (by) => step(by));
  let current = book.dataset.book === "last" ? last : 0;
  function show(index: number): void {
    current = index;
    pages.forEach((page, i) => {
      page.toggleAttribute("data-turned", i < index);
      page.inert = i !== index;
    });
    setEnds(index, pages.length);
  }
  pages.forEach((page, i) => page.style.setProperty("--leaf", String(pages.length - i)));
  book.dataset.ready = "";
  show(current);
}

export function setupFormats(calm: boolean): void {
  setupCover(calm);
  setupOpening(calm);
  setupBirthday(calm);
  setupStory(calm);
  setupSheets(calm);
  setupBook();
}
