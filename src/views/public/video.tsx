import { youtubeLink } from "../../domain/youtube";
import type { PublicMessages } from "../../i18n/public-messages";
import { photoUrl } from "../../lib/photo-url";
import { Block } from "./blocks";

/** Behind the play button is the page's own cover photo: a picture from YouTube would tell it who opens the page. */
export function VideoBlock({ youtubeId, cover, m }: { youtubeId: string | null; cover: string | undefined; m: PublicMessages }) {
  if (!youtubeId) return null;
  return (
    <Block id="video" title={m.video}>
      <div class="aspect-video w-full overflow-hidden rounded-box bg-neutral">
        <a href={youtubeLink(youtubeId)} target="_blank" rel="noopener noreferrer" data-video={youtubeId} aria-label={m.playVideo} class="group relative grid size-full place-items-center text-neutral-content">
          {cover && <img src={photoUrl(cover)} alt="" loading="lazy" class="absolute inset-0 size-full object-cover opacity-60" />}
          <span class="relative grid size-16 place-items-center rounded-full bg-primary text-primary-content transition-transform group-hover:scale-105 motion-reduce:transition-none">
            <svg viewBox="0 0 24 24" class="size-7 translate-x-0.5" fill="currentColor" aria-hidden="true">
              <path d="M7 4.5v15a1 1 0 0 0 1.52.85l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 7 4.5z" />
            </svg>
          </span>
        </a>
      </div>
      <p class="text-center text-xs opacity-70">{m.videoNote}</p>
    </Block>
  );
}
