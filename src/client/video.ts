import { YOUTUBE_PLAYER } from "../domain/youtube";

/** Nothing is asked of YouTube before the guest presses play. Without this script the link opens YouTube. */
function play(link: HTMLAnchorElement, id: string): void {
  const player = document.createElement("iframe");
  player.src = `${YOUTUBE_PLAYER}/embed/${id}?autoplay=1&playsinline=1&rel=0`;
  player.title = link.getAttribute("aria-label") ?? "YouTube";
  player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  // YouTube refuses to play for a page that does not say where it is.
  player.referrerPolicy = "strict-origin-when-cross-origin";
  player.className = "size-full";
  for (const audio of document.querySelectorAll("audio")) audio.pause();
  link.replaceWith(player);
  player.focus();

  // A slide or book page the guest has left should fall silent.
  const sheet = player.closest<HTMLElement>("[data-slide], .book-page");
  if (!sheet) return;
  const watcher = new MutationObserver(() => {
    if (sheet.matches("[data-slide]") ? sheet.hasAttribute("data-current") : !sheet.inert) return;
    watcher.disconnect();
    player.replaceWith(link);
  });
  watcher.observe(sheet, { attributes: true, attributeFilter: ["data-current", "inert"] });
}

export function setupVideo(): void {
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest<HTMLAnchorElement>("a[data-video]");
    const id = link?.dataset.video;
    if (!link || !id) return;
    event.preventDefault();
    play(link, id);
  });
}
