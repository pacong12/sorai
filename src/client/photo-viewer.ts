import { loadScript, loadStyles } from "./lazy";

/** Reels and stacks already answer a tap, and slides and book pages turn with one. */
const VIEWABLE = ".gallery-grid .photo-card, .gallery-mosaic .photo-card, .gallery-spotlight .photo-card";
const PAGED = "[data-story], [data-book]";
const DRAG_PX = 10;

/** T-078: a tap on a gallery photo shows all of it. */
export function setupPhotoViewer(calm: boolean): void {
  for (const gallery of document.querySelectorAll<HTMLElement>("#gallery")) {
    if (gallery.closest(PAGED)) continue;
    const { viewLabel, closeLabel, previousLabel, nextLabel } = gallery.dataset;
    const cards = [...gallery.querySelectorAll<HTMLElement>(VIEWABLE)];
    const images = cards.flatMap((card) => [...card.querySelectorAll("img")].slice(0, 1));
    if (images.length !== cards.length) continue;
    const open = async (index: number) => {
      try {
        const [{ openPhotos }] = await Promise.all([loadScript<typeof import("./photos")>("photos.js"), loadStyles("photos.css")]);
        openPhotos(images, index, { close: closeLabel ?? "", previous: previousLabel ?? "", next: nextLabel ?? "" }, calm);
      } catch {
        const image = images[index];
        if (image) window.location.assign(image.src);
      }
    };
    cards.forEach((card, index) => {
      let from = 0;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `${viewLabel ?? ""} ${index + 1}`.trim());
      card.classList.add("cursor-zoom-in");
      card.addEventListener("pointerdown", (event) => {
        from = event.clientX;
      });
      card.addEventListener("click", (event) => {
        // A swipe through the spotlight also ends in a click.
        if (event.detail === 0 || Math.abs(event.clientX - from) < DRAG_PX) void open(index);
      });
      card.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        void open(index);
      });
    });
  }
}
