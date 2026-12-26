import { clockText } from "./recorder";

const STEPS = 1000;

/** Our own buttons for a voice or a song. Without this script the browser's player is there instead. */
function setupPlayer(root: HTMLElement): void {
  const audio = root.querySelector("audio");
  const button = root.querySelector<HTMLButtonElement>("[data-play]");
  const position = root.querySelector<HTMLInputElement>('input[type="range"]');
  const clock = root.querySelector<HTMLElement>("[data-player-clock]");
  if (!audio || !button || !position || !clock) return;
  const names = { play: button.getAttribute("aria-label") ?? "", pause: button.dataset.pause ?? "" };
  // A fresh recording does not say how long it is until it has been played.
  const length = () => (Number.isFinite(audio.duration) ? audio.duration : 0);
  const show = () => {
    button.toggleAttribute("data-on", !audio.paused);
    button.setAttribute("aria-label", audio.paused ? names.play : names.pause);
    position.disabled = length() === 0;
    position.value = String(length() ? (audio.currentTime / length()) * STEPS : 0);
    position.setAttribute("aria-valuetext", clockText(Math.floor(audio.currentTime)));
    clock.textContent = clockText(Math.floor(audio.currentTime || (audio.paused ? length() : 0)));
  };
  button.addEventListener("click", () => {
    if (audio.paused) audio.play().catch(show);
    else audio.pause();
  });
  position.addEventListener("input", () => {
    audio.currentTime = (Number(position.value) / STEPS) * length();
  });
  for (const event of ["play", "pause", "ended", "timeupdate", "loadedmetadata", "durationchange", "emptied"]) audio.addEventListener(event, show);
  audio.controls = false;
  for (const part of [button, position, clock]) part.hidden = false;
  show();
}

export function setupPlayers(): void {
  for (const root of document.querySelectorAll<HTMLElement>("[data-player]")) setupPlayer(root);
}
