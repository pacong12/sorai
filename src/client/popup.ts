import { hasGraphics, isWeakDevice } from "./device";
import { loadScript } from "./lazy";
import { startSong } from "./player";

/** Somebody who opens the card sooner waits for the picture at most this long; then the card opens as it does without one. */
const LONGEST_WAIT_MS = 6000;

/**
 * T-139: the envelope, book, folded card and sheet of some themes stand up in 3D. three.js comes only to those pages, after
 * everything a guest reads is there. Words, forms and buttons stay parts of the page; src/client/formats.ts goes on opening it
 * and turning its pages, and the picture follows what it does.
 */
export function setupPopUp(): void {
  const main = document.querySelector<HTMLElement>("main[data-pops]");
  const host = main?.querySelector<HTMLElement>(".envelope-stage, .fold-stage, .book-stage, .sheet-ground");
  if (!main || !host || isWeakDevice() || !hasGraphics()) return;
  const opener = host.querySelector<HTMLAnchorElement>("[data-opener]");
  let isDone = false;
  let isWaiting = false;
  const done = () => {
    if (isDone) return;
    isDone = true;
    opener?.removeAttribute("data-waits");
    if (isWaiting) opener?.click();
  };
  opener?.addEventListener("click", (event) => {
    if (isDone || host.dataset.opens === "open") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (isWaiting) return;
    isWaiting = true;
    opener.dataset.waits = "";
    // A browser only lets the song begin in the tap itself.
    startSong();
    window.setTimeout(done, LONGEST_WAIT_MS);
  }, { capture: true });
  const giveUp = () => {
    delete main.dataset.popup;
    host.removeAttribute("data-opens-in");
    done();
  };
  const load = async () => {
    try {
      const { start } = await loadScript<typeof import("./popups/minang")>(`popup-${main.dataset.pops ?? ""}.js`);
      // Opened without it while it was on its way: changing everything now would only confuse.
      if (isDone) return;
      await start({ main, host, giveUp });
    } catch {
      giveUp();
    }
    done();
  };
  if (document.readyState === "complete") void load();
  else window.addEventListener("load", () => void load(), { once: true });
}
