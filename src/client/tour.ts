import { loadScript } from "./lazy";
import { startSong } from "./player";

type Device = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
const LITTLE_MEMORY = 2;
/** On a slow connection the guest reads the page as it is instead. */
const LONGEST_WAIT_MS = 9000;

export type House = { main: HTMLElement; cover: HTMLElement; inside: HTMLElement; rooms: HTMLElement[]; nav: HTMLElement };
export type Walk = { /** The doors swing open. */ open: () => void; /** To a room without the way there, counted from 0. */ goTo: (room: number) => void; stop: () => void };

const hasGraphics = () => document.createElement("canvas").getContext("webgl2") !== null;

/** T-134: three.js comes only to pages that are a house to walk through, and only after everything a guest reads is there. */
export function setupTour(): void {
  const inside = document.querySelector<HTMLElement>("[data-tour-rooms]");
  const main = inside?.closest("main");
  const cover = main?.querySelector<HTMLElement>(":scope > header");
  const nav = main?.querySelector<HTMLElement>("[data-tour-nav]");
  const { connection, deviceMemory = LITTLE_MEMORY + 1 } = navigator as Device;
  if (!inside || !main || !cover || !nav || connection?.saveData || deviceMemory <= LITTLE_MEMORY || !hasGraphics()) return;
  const opener = cover.querySelector<HTMLAnchorElement>(".page-open");
  const rooms = [...inside.querySelectorAll<HTMLElement>("[data-room]")];
  const house: House = { main, cover, inside, rooms, nav };

  // A guest who comes back from sending an answer, or by a link to one part, goes straight to that room.
  const target = window.location.hash.slice(1);
  const answered = main.hasAttribute("data-answered");
  const wanted = target && target !== "inside" ? target : answered ? (inside.dataset.answer ?? "") : "";
  const firstRoom = wanted ? Math.max(0, rooms.findIndex((room) => room.id === wanted || room.querySelector(`#${CSS.escape(wanted)}`))) : 0;
  const isInside = answered || target !== "";
  if (isInside) main.dataset.tour = "loading";
  const flash = inside.querySelector("[data-tour-flash]");
  if (flash) rooms[firstRoom]?.prepend(flash);

  let walk: Walk | undefined;
  let gaveUp = false;
  let isWaiting = false;
  const enter = () => {
    for (let next = cover.nextElementSibling; next; next = next.nextElementSibling) if (next instanceof HTMLElement && next !== nav) next.hidden = false;
    main.toggleAttribute("data-celebrate", true);
    main.toggleAttribute("data-opening", true);
    walk?.open();
  };
  const asPage = () => {
    if (gaveUp) return;
    gaveUp = true;
    delete main.dataset.tour;
    delete main.dataset.opening;
    nav.hidden = true;
    opener?.classList.remove("btn-disabled");
    if (isWaiting) opener?.click();
  };
  // Ahead of src/client/formats.ts, which would scroll down into the page.
  document.addEventListener("click", (event) => {
    if (gaveUp || !opener || !(event.target instanceof Element) || event.target.closest(".page-open") !== opener) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    // A browser only lets the song begin in the tap itself.
    startSong();
    if (walk) return enter();
    isWaiting = true;
    opener.classList.add("btn-disabled");
  }, { capture: true });

  const timer = window.setTimeout(asPage, LONGEST_WAIT_MS);
  const load = async () => {
    try {
      const { start } = await loadScript<typeof import("./gebyok")>("gebyok.js");
      const ready = await start(house, { isInside, firstRoom, giveUp: asPage });
      if (gaveUp) return ready.stop();
      window.clearTimeout(timer);
      walk = ready;
      main.dataset.tour = "on";
      nav.hidden = false;
      if (isInside) ready.goTo(firstRoom);
      opener?.classList.remove("btn-disabled");
      if (isWaiting) enter();
      isWaiting = false;
    } catch {
      asPage();
    }
  };
  if (document.readyState === "complete") void load();
  else window.addEventListener("load", () => void load(), { once: true });
}
