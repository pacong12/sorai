/** Plays the real demo of a page, quickly, inside the card that links to it: it opens, moves through its parts and answers. */
const HOVER_WAIT_MS = 180;
const TOUCH_WAIT_MS = 700;
/** Lets the cover of the page draw itself before it is opened. */
const COVER_MS = 1100;
const TAP_MS = 380;
const MOVE_MS = 520;
const HOLD_MS = 480;
const FADE_MS = 300;
const MOST_STOPS = 7;
const MOST_ROUNDS = 3;
/** Width of the page before it is scaled into the card; a wide card shows a wider page. */
const PHONE_WIDTH = 390;
const WIDE_WIDTH = 540;

type Play = { card: HTMLElement; stop: () => void };
let playing: Play | undefined;

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** The pages scroll with scrollIntoView, which would move the page around the frame along with it. */
function keepScrollInside(view: Window & typeof globalThis): void {
  view.Element.prototype.scrollIntoView = function (this: Element) {
    const box = this.getBoundingClientRect();
    const track = this.closest(".story-track");
    if (track && track !== this) track.scrollBy({ left: box.left - track.getBoundingClientRect().left, behavior: "smooth" });
    else view.scrollTo({ top: box.top + view.scrollY, behavior: "smooth" });
  };
}

function play(card: HTMLElement): void {
  const box = card.querySelector<HTMLElement>("[data-demo-box]");
  const address = card.dataset.demo;
  if (!box || !address || playing?.card === card) return;
  playing?.stop();

  const frame = document.createElement("iframe");
  const finger = document.createElement("span");
  let isStopped = false;
  let rounds = 0;
  const stop = () => {
    if (isStopped) return;
    isStopped = true;
    if (playing?.card === card) playing = undefined;
    frame.style.opacity = "0";
    finger.remove();
    window.setTimeout(() => frame.remove(), FADE_MS);
  };
  playing = { card, stop };

  const width = box.clientWidth > box.clientHeight ? WIDE_WIDTH : PHONE_WIDTH;
  const scale = box.clientWidth / width;
  frame.className = "demo-frame";
  frame.tabIndex = -1;
  frame.inert = true;
  frame.setAttribute("aria-hidden", "true");
  frame.style.width = `${width}px`;
  frame.style.height = `${Math.ceil(box.clientHeight / scale)}px`;
  frame.style.transform = `scale(${scale})`;
  finger.className = "demo-finger";

  /** Resolves later, or never once the demo has been stopped. */
  const wait = (ms: number) => new Promise<void>((done) => window.setTimeout(() => !isStopped && done(), ms));

  async function tap(target: HTMLElement): Promise<void> {
    const at = target.getBoundingClientRect();
    finger.style.left = `${(at.left + at.width / 2) * scale}px`;
    finger.style.top = `${(at.top + at.height / 2) * scale}px`;
    box?.append(finger);
    await wait(TAP_MS);
    target.click();
    finger.remove();
  }

  const scrollBy = (view: Window, distance: number) =>
    new Promise<void>((done) => {
      const from = view.scrollY;
      const start = performance.now();
      const step = (now: number) => {
        if (isStopped) return;
        const t = Math.min(1, (now - start) / MOVE_MS);
        view.scrollTo({ top: from + distance * easeInOut(t), behavior: "instant" });
        if (t < 1) window.requestAnimationFrame(step);
        else done();
      };
      window.requestAnimationFrame(step);
    });

  /** Stories and books turn their pages; every other page scrolls. */
  async function tour(view: Window, page: Document): Promise<void> {
    const opener = page.querySelector<HTMLElement>("[data-opener], [data-format='scroll'] .page-open");
    if (opener) {
      await tap(opener);
      await wait(opener.matches("[data-opener]") ? 2000 : 900);
    }
    const next = page.querySelector<HTMLButtonElement>('[data-step="1"]');
    if (next) {
      for (let stop = 0; stop < MOST_STOPS && !next.disabled; stop += 1) {
        await tap(next);
        await wait(MOVE_MS + HOLD_MS);
      }
      return;
    }
    const answer = page.querySelector<HTMLInputElement>('input[name="attendance"]');
    const left = page.documentElement.scrollHeight - view.innerHeight - view.scrollY;
    const distance = Math.max(view.innerHeight * 0.8, left / MOST_STOPS);
    for (let moved = 0; moved < left - 1; moved += distance) {
      await scrollBy(view, Math.min(distance, left - moved));
      await wait(HOLD_MS);
      const at = answer?.closest("label")?.getBoundingClientRect() ?? answer?.getBoundingClientRect();
      if (answer && !answer.checked && at && at.top > 0 && at.bottom < view.innerHeight) {
        await tap(answer);
        await wait(HOLD_MS);
      }
    }
  }

  frame.addEventListener("load", async () => {
    const view = frame.contentWindow as (Window & typeof globalThis) | null;
    const page = frame.contentDocument;
    if (isStopped || !view || !page?.querySelector("main")) return stop();
    keepScrollInside(view);
    page.documentElement.classList.add("demo-page");
    frame.style.opacity = "1";
    await wait(COVER_MS);
    await tour(view, page);
    await wait(HOLD_MS * 2);
    rounds += 1;
    if (rounds >= MOST_ROUNDS) return stop();
    frame.style.opacity = "0";
    await wait(FADE_MS);
    view.location.reload();
  });
  frame.src = address;
  box.append(frame);
}

const stopCard = (card: HTMLElement) => playing?.card === card && playing.stop();

/** With a mouse or the keyboard: the card under the pointer or in focus. */
function playOnPointer(cards: readonly HTMLElement[]): void {
  for (const card of cards) {
    let timer = 0;
    const start = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => play(card), HOVER_WAIT_MS);
    };
    const end = () => {
      window.clearTimeout(timer);
      stopCard(card);
    };
    card.addEventListener("pointerenter", start);
    card.addEventListener("pointerleave", end);
    card.addEventListener("focus", () => card.matches(":focus-visible") && start());
    card.addEventListener("blur", end);
  }
}

/** On a touch screen: the card that rests nearest to the middle of the screen. */
function playInView(cards: readonly HTMLElement[]): void {
  let timer = 0;
  const seen = new Set<HTMLElement>();
  const middle = (card: HTMLElement) => {
    const box = card.getBoundingClientRect();
    return Math.abs(box.top + box.height / 2 - window.innerHeight / 2);
  };
  const choose = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const [nearest] = [...seen].sort((a, b) => middle(a) - middle(b));
      if (nearest) play(nearest);
    }, TOUCH_WAIT_MS);
  };
  const watcher = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!(target instanceof HTMLElement)) continue;
        if (isIntersecting) seen.add(target);
        else {
          seen.delete(target);
          stopCard(target);
        }
      }
      choose();
    },
    { rootMargin: "-20% 0px" },
  );
  for (const card of cards) watcher.observe(card);
  window.addEventListener("scroll", choose, { passive: true });
}

/** Loading a page for each card is not worth it on a connection where people pay for every megabyte. */
const savesData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

export function startCardDemos(): void {
  const cards = [...document.querySelectorAll<HTMLElement>("[data-demo]")];
  if (cards.length === 0 || savesData()) return;
  if (window.matchMedia("(hover: hover)").matches) playOnPointer(cards);
  else playInView(cards);
  document.addEventListener("visibilitychange", () => document.hidden && playing?.stop());
}
