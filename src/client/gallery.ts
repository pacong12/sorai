/** Spotlight and stack show one photo at a time; the strip of film can be stopped with a tap. Without this script all photos are in a row to swipe. */
const AUTOPLAY_MS = 5000;
const THROW_MS = 700;
/** How many photos of a pile show from under the top one. */
const PEEKING = 3;

function setupTurns(root: HTMLElement, calm: boolean): void {
  const pile = root.firstElementChild;
  const cards = [...root.querySelectorAll<HTMLElement>(".photo-card")];
  const count = root.querySelector<HTMLElement>("[data-turn-count]");
  if (!(pile instanceof HTMLElement) || cards.length === 0) return;
  let current = 0;
  let timer = 0;
  const show = (index: number) => {
    current = (index + cards.length) % cards.length;
    cards.forEach((card, i) => {
      const at = (i - current + cards.length) % cards.length;
      card.style.setProperty("--at", String(at));
      card.toggleAttribute("data-current", at === 0);
      card.toggleAttribute("data-deep", at > PEEKING);
      // The last one is the photo that is just leaving.
      card.toggleAttribute("data-far", at > PEEKING && at < cards.length - 1);
      card.dataset.side = i % 2 ? "left" : "right";
    });
    if (count) count.textContent = `${current + 1} / ${cards.length}`;
  };
  const turn = (by: number) => {
    const top = cards[current];
    show(current + by);
    if (by > 0 && root.dataset.turns === "stack" && !calm && top) {
      top.dataset.thrown = "";
      window.setTimeout(() => top.removeAttribute("data-thrown"), THROW_MS);
    }
  };
  // Whoever turns the photos by hand keeps control of them.
  const byHand = (by: number) => {
    window.clearInterval(timer);
    // Changes that the guest asked for are read out; the ones that happen by themselves are not.
    count?.setAttribute("aria-live", "polite");
    turn(by);
  };
  root.dataset.live = "";
  show(0);
  if (cards.length === 1) return;
  for (const button of root.querySelectorAll<HTMLButtonElement>("[data-turn]")) button.addEventListener("click", () => byHand(Number(button.dataset.turn)));
  let from: number | undefined;
  const isRtl = document.documentElement.dir === "rtl";
  pile.addEventListener("pointerdown", (event) => {
    from = event.clientX;
  });
  pile.addEventListener("pointerup", (event) => {
    const moved = event.clientX - (from ?? event.clientX);
    if (Math.abs(moved) > 40) byHand(moved < 0 === isRtl ? -1 : 1);
    else if (root.dataset.turns === "stack") byHand(1);
  });
  if (calm || root.dataset.turns !== "spotlight") return;
  new IntersectionObserver(
    ([entry], watcher) => {
      if (!entry?.isIntersecting) return;
      watcher.disconnect();
      timer = window.setInterval(() => {
        if (!root.matches(":hover, :focus-within") && !document.hidden) turn(1);
      }, AUTOPLAY_MS);
    },
    { threshold: 0.4 },
  ).observe(root);
}

const REEL_PX_PER_S = 45;
const LOADED_AHEAD = 24;

/** Keeps one pace whatever the number of photos, and has the first ones ready before they come into view. */
function setupReel(reel: HTMLElement): void {
  const strip = reel.querySelector<HTMLElement>(".reel-strip");
  reel.addEventListener("click", () => reel.toggleAttribute("data-paused"));
  new IntersectionObserver(
    ([entry], watcher) => {
      if (!entry?.isIntersecting) return;
      watcher.disconnect();
      // Measured only now: behind a closed cover the strip has no width.
      strip?.style.setProperty("--reel-time", `${Math.round(strip.scrollWidth / 2 / REEL_PX_PER_S)}s`);
      for (const photo of [...reel.querySelectorAll("img")].slice(0, LOADED_AHEAD)) photo.loading = "eager";
    },
    { rootMargin: "100%" },
  ).observe(reel);
}

export function setupGallery(calm: boolean): void {
  for (const root of document.querySelectorAll<HTMLElement>("[data-turns]")) setupTurns(root, calm);
  for (const reel of document.querySelectorAll<HTMLElement>("[data-reel]")) setupReel(reel);
}
