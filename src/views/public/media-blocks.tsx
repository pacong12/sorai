import type { PublicMessages } from "../../i18n/public-messages";
import type { TrackRow } from "../../modules/media/media.repository";

/** Never autoplays (PRD §8): the guest starts the music with the player's own button. */
export function MusicBlock({ track }: { track: TrackRow }) {
  return (
    <figure data-reveal class="flex flex-col items-center gap-2 text-center">
      <figcaption class="text-sm opacity-70 [overflow-wrap:anywhere]">
        {track.title} · {track.artist}
      </figcaption>
      <audio src={`/music/${track.storageKey}`} controls loop preload="none" class="w-full max-w-sm" />
    </figure>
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
