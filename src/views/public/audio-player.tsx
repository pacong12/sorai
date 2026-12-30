import type { PublicMessages } from "../../i18n/public-messages";

type AudioPlayerProps = { src?: string; label: string; m: PublicMessages; loop?: boolean; isPreview?: boolean };

/** Turns into a pause sign with data-on on the group around it. */
export const PlayIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" class="size-5 fill-current">
    <path d="M7 4.5V19.5L19.5 12Z" class="group-data-on:hidden" />
    <path d="M6.5 4.5H10V19.5H6.5ZM14 4.5H17.5V19.5H14Z" class="hidden group-data-on:block" />
  </svg>
);

/** The browser's player until src/client/player.ts puts our own buttons in its place. */
export function AudioPlayer({ src, label, m, loop = false, isPreview = false }: AudioPlayerProps) {
  return (
    <div data-player data-voice-preview={isPreview ? "" : undefined} hidden={isPreview} role="group" aria-label={label} class={`w-full max-w-sm items-center gap-3 ${isPreview ? "flex [&[hidden]]:hidden" : "flex"}`}>
      <audio {...(src ? { src } : {})} controls loop={loop} preload="none" aria-label={label} class="w-full [&:not([controls])]:hidden" />
      <button type="button" hidden data-play data-pause={m.pause} aria-label={m.play} class="group btn btn-circle btn-primary shrink-0">
        <PlayIcon />
      </button>
      <input type="range" hidden min="0" max="1000" value="0" aria-label={label} class="range range-primary range-xs min-w-0 flex-1" />
      <span hidden data-player-clock class="shrink-0 text-sm tabular-nums" />
    </div>
  );
}
