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

const song = () => document.querySelector<HTMLAudioElement>("[data-music] audio");

/** The button that stays in reach, and silence while the guest looks at another tab or puts the phone away. */
function followSong(audio: HTMLAudioElement): void {
  const dock = document.querySelector<HTMLButtonElement>("[data-music-dock]");
  if (dock) {
    const names = { play: dock.getAttribute("aria-label") ?? "", pause: dock.dataset.pause ?? "" };
    const show = () => {
      dock.toggleAttribute("data-on", !audio.paused);
      dock.setAttribute("aria-label", audio.paused ? names.play : names.pause);
    };
    dock.addEventListener("click", () => {
      if (audio.paused) audio.play().catch(show);
      else audio.pause();
    });
    for (const event of ["play", "pause"]) audio.addEventListener(event, show);
    show();
    dock.hidden = false;
  }
  let wasPlaying = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      wasPlaying = !audio.paused;
      audio.pause();
    } else if (wasPlaying) audio.play().catch(() => undefined);
  });
}

/** T-133: the song begins as the guest opens the page. That tap is what lets a browser play it; one that still refuses leaves the player as it was. */
export function startSong(): void {
  const audio = song();
  if (!audio?.paused) return;
  audio.play().then(() => followSong(audio), () => undefined);
}
