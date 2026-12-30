import type { PublicMessages } from "../../i18n/public-messages";
import { AudioPlayer, PlayIcon } from "./audio-player";
import type { TrackRow } from "../../modules/media/media.repository";

/** Starts when the guest opens the page (src/client/player.ts), or with the player's own button; never before a tap. */
export function MusicBlock({ track, m }: { track: TrackRow; m: PublicMessages }) {
  return (
    <figure data-music data-reveal class="music flex flex-col items-center gap-2 text-center">
      <figcaption class="text-sm opacity-70 [overflow-wrap:anywhere]">
        {track.title} · {track.artist}
      </figcaption>
      <AudioPlayer loop src={track.storageKey.startsWith("/") ? track.storageKey : `/music/${track.storageKey}`} label={track.title} m={m} />
    </figure>
  );
}

/** T-133: in reach from anywhere on the page while a song plays that began with the opening. */
export function MusicDock({ m }: { m: PublicMessages }) {
  return (
    <button type="button" hidden data-music-dock data-pause={m.pause} aria-label={m.play} class="music-dock group btn btn-circle btn-primary">
      <PlayIcon />
    </button>
  );
}

/** F-26: the guest shows this at the reception desk; it opens the desk page for this guest. */
export function CheckinQrBlock({ src, m }: { src: string; m: PublicMessages }) {
  return (
    <section class="flex flex-col items-center gap-3 text-center">
      <h2 class="text-xl font-semibold">{m.checkinTitle}</h2>
      <img src={src} alt={m.checkinTitle} width={200} height={200} class="rounded-box bg-white p-2" />
      <p class="text-sm opacity-70">{m.checkinHint}</p>
    </section>
  );
}
