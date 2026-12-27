import { YOUTUBE_PLAYER } from "../domain/youtube";

function youtubePlayer(id: string): HTMLIFrameElement {
  const player = document.createElement("iframe");
  player.src = `${YOUTUBE_PLAYER}/embed/${id}?autoplay=1&playsinline=1&rel=0`;
  player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  // YouTube refuses to play for a page that does not say where it is.
  player.referrerPolicy = "strict-origin-when-cross-origin";
  player.className = "size-full";
  return player;
}

function filePlayer(src: string): HTMLVideoElement {
  const player = document.createElement("video");
  player.controls = true;
  player.playsInline = true;
  player.autoplay = true;
  player.src = src;
  player.className = "size-full object-contain";
  return player;
}

/** Nothing is fetched before the guest presses play. Without this script the link opens the video. */
function play(link: HTMLAnchorElement, player: HTMLIFrameElement | HTMLVideoElement): void {
  player.title = link.getAttribute("aria-label") ?? "Video";
  for (const audio of document.querySelectorAll("audio")) audio.pause();
  link.replaceWith(player);
  player.focus();

  // A slide or book page the guest has left should fall silent.
  const sheet = player.closest<HTMLElement>("[data-slide], .book-page");
  if (!sheet) return;
  const watcher = new MutationObserver(() => {
    if (sheet.matches("[data-slide]") ? sheet.hasAttribute("data-current") : !sheet.inert) return;
    watcher.disconnect();
    if (player instanceof HTMLVideoElement) player.pause();
    player.replaceWith(link);
  });
  watcher.observe(sheet, { attributes: true, attributeFilter: ["data-current", "inert"] });
}

export function setupVideo(): void {
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest<HTMLAnchorElement>("a[data-video], a[data-video-file]");
    if (!link) return;
    event.preventDefault();
    play(link, link.dataset.video ? youtubePlayer(link.dataset.video) : filePlayer(link.href));
  });
}
