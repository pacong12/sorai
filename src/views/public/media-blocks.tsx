import type { MediaRow, TrackRow } from "../../modules/media/media.repository";

export function GalleryBlock({ photos }: { photos: MediaRow[] }) {
  if (photos.length === 0) return null;
  return (
    <section data-reveal class="flex flex-col gap-4">
      <h2 class="text-center text-2xl font-semibold text-primary">Galeri</h2>
      <div class="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2">
        {photos.map((photo) => (
          <img src={`/media/${photo.storageKey}`} alt="" class="aspect-square w-full rounded-box object-cover" loading="lazy" />
        ))}
      </div>
    </section>
  );
}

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
export function CheckinQrBlock({ src }: { src: string }) {
  return (
    <section class="flex flex-col items-center gap-3 text-center">
      <h2 class="text-xl font-semibold">QR check-in</h2>
      <img src={src} alt="QR check-in" width={200} height={200} class="rounded-box bg-white p-2" />
      <p class="text-sm opacity-70">Tunjukkan QR ini ke penerima tamu.</p>
    </section>
  );
}
