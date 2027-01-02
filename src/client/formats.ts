import { countedUp } from "../domain/page-numbers";
import { setupCake } from "./cake";
import { setupDepth } from "./depth";
import { startSong } from "./player";

/** How envelopes, folded cards, stories and books move. Without this script their content is still all there. */
const OPENING_MS = 1300;
/** The seal breaks, the flap lifts, and the card comes out and towards the guest. */
const ENVELOPE_MS = 2300;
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

/** The guest opens the page: its song begins, and a theme may mark the moment, such as with confetti. */
function celebrate(): void {
  startSong();
  document.querySelector("main")?.toggleAttribute("data-celebrate", true);
}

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

/** The drawings stand still and empty until the guest gets to them. The answer starts the watching. */
function startInView(drawings: readonly HTMLElement[], options: IntersectionObserverInit): () => void {
  for (const drawing of drawings) drawing.dataset.waiting = "";
  const starts = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.removeAttribute("data-waiting");
      starts.unobserve(target);
    }
  }, options);
  return () => {
    for (const drawing of drawings) starts.observe(drawing);
  };
}

/** T-128: a long page its owner drew. A cover without a button to open it has everything below it from the start. */
function setupLong(calm: boolean): void {
  const cover = document.querySelector<HTMLElement>("[data-long-cover]");
  const inside = document.querySelector<HTMLElement>("[data-long-rest]");
  const stage = cover?.closest("article");
  if (!cover || !inside || !stage) return;
  if (!calm) startInView([...inside.querySelectorAll<HTMLElement>(".dz")], { threshold: 0.2 })();
  const opener = cover.querySelector<HTMLAnchorElement>('a[href="#inside"]');
  if (!opener || isOpenAlready()) return;
  const rest = [inside, ...after(stage)];
  for (const part of rest) part.hidden = true;
  window.scrollTo(0, 0);
  opener.addEventListener("click", (event) => {
    event.preventDefault();
    for (const part of rest) part.hidden = false;
    celebrate();
    inside.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  });
}

/** Envelope and folded card: what is inside stays out of reach until the guest opens it. A drawn card can be folded and come in an envelope (T-130). */
function setupOpening(calm: boolean): void {
  for (const stage of document.querySelectorAll<HTMLElement>("[data-opens]")) setupStage(stage, calm);
}
function setupStage(stage: HTMLElement, calm: boolean): void {
  const openers = stage.querySelectorAll<HTMLAnchorElement>('[data-opener], a[href="#inside"]');
  const inside = stage.querySelector<HTMLElement>("#inside, .door-inside");
  /** Of a drawn card, which opens to the side. */
  const front = stage.querySelector<HTMLElement>(".door-front");
  const rest = after(stage);
  const later = rest.find((part) => part.matches("[data-opened]"));
  const show = () => {
    stage.dataset.opens = "open";
    if (inside) inside.inert = false;
    if (front) front.inert = true;
    for (const part of rest) part.hidden = false;
  };
  stage.dataset.live = "";
  if (stage.dataset.opens === "open" || isOpenAlready()) return show();
  const start = front && inside && !calm ? startInView([...inside.querySelectorAll<HTMLElement>(".dz")], { threshold: 0.2 }) : undefined;
  if (inside) inside.inert = true;
  for (const part of rest) part.hidden = true;
  const open = () => {
    if (stage.dataset.opens === "open") return;
    stage.dataset.opens = "open";
    start?.();
    celebrate();
    window.setTimeout(
      () => {
        show();
        (later ?? stage).scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
      },
      calm ? 0 : Number(stage.dataset.opensIn) ? Number(stage.dataset.opensIn) : stage.querySelector(".envelope") ? ENVELOPE_MS : OPENING_MS,
    );
  };
  for (const opener of openers)
    opener.addEventListener("click", (event) => {
      event.preventDefault();
      open();
    });
  front?.addEventListener("click", (event) => {
    if (isPlainTap(event)) open();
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
  // Their elements wait for the guest, or they would have moved before anybody saw them.
  if (!calm) startInView(sheets.slice(1).flatMap((sheet) => [...sheet.querySelectorAll<HTMLElement>(".dz")]), { root: track, threshold: 0.4 })();
  const turns = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) if (isIntersecting && target instanceof HTMLElement) show(sheets.indexOf(target));
    },
    { root: track, threshold: 0.6 },
  );
  for (const sheet of sheets) turns.observe(sheet);
  root.dataset.live = "";
  show(0);
}

function setupBook(calm: boolean): void {
  const book = document.querySelector<HTMLElement>("[data-book]");
  if (!book) return;
  const pages = [...book.querySelectorAll<HTMLElement>(".book-page")];
  const stage = book.parentElement ?? book;
  const last = pages.length - 1;
  const count = stage.querySelector<HTMLElement>("[data-sheet-count]");
  if (!calm) for (const drawing of book.querySelectorAll<HTMLElement>(".book-page:not(:first-child) .dz")) drawing.dataset.waiting = "";
  const step = (by: number) => show(Math.min(last, Math.max(0, current + by)));
  const setEnds = setupSteps(stage, book, (by) => step(by));
  let current = book.dataset.book === "last" ? last : 0;
  function show(index: number): void {
    current = index;
    pages.forEach((page, i) => {
      page.toggleAttribute("data-turned", i < index);
      page.inert = i !== index;
    });
    pages[index]?.querySelector(".dz")?.removeAttribute("data-waiting");
    if (count) count.textContent = `${index + 1} / ${pages.length}`;
    setEnds(index, pages.length);
  }
  pages.forEach((page, i) => page.style.setProperty("--leaf", String(pages.length - i)));
  book.dataset.ready = "";
  show(current);
}

export function setupFormats(calm: boolean): void {
  setupCover(calm);
  setupLong(calm);
  setupOpening(calm);
  setupBirthday(calm);
  setupStory(calm);
  setupSheets(calm);
  setupBook(calm);
  setupDepth(calm);
}
