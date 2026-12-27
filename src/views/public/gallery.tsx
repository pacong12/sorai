import { type Child, useContext } from "hono/jsx";
import { type GalleryLayout, mosaicTiles } from "../../domain/gallery";
import type { PublicMessages } from "../../i18n/public-messages";
import { photoUrl } from "../../lib/photo-url";
import { cornerOf } from "../scenes/corners";
import { PageHeading, ThemeContext } from "./blocks";

type CardProps = { photo: string; class?: string; /** A copy that only keeps a moving strip full. */ isCopy?: boolean };

/** A gallery photo of any shape in the theme's own mount, with an ornament on two corners. The mounts are in src/gallery.css. */
export function PhotoCard({ photo, class: extra = "", isCopy = false }: CardProps) {
  const theme = useContext(ThemeContext);
  const corner = theme !== "plain" && <svg viewBox="-50 -50 100 100" aria-hidden="true">{cornerOf(theme)}</svg>;
  return (
    <figure class={`photo-card ${extra}`} aria-hidden={isCopy ? "true" : undefined}>
      <span>
        <img src={photoUrl(photo)} alt="" loading="lazy" />
      </span>
      {corner}
      {corner}
    </figure>
  );
}

/** Enough photos in one round of the strip to pass the widest screen. */
const MIN_ON_STRIP = 8;

type LayoutProps = { layout: GalleryLayout; photos: readonly string[]; m: PublicMessages; isWide?: boolean };

function Photos({ layout, photos, m, isWide = false }: LayoutProps) {
  switch (layout) {
    case "grid":
      return <div class="page-gallery gallery-grid">{photos.map((photo) => <PhotoCard photo={photo} />)}</div>;
    case "mosaic": {
      const tiles = mosaicTiles(photos.length);
      return <div class="page-gallery gallery-mosaic">{photos.map((photo, i) => <PhotoCard photo={photo} class={`tile-${tiles[i]}`} />)}</div>;
    }
    case "reel": {
      const round = Array.from({ length: Math.ceil(MIN_ON_STRIP / photos.length) }, () => photos).flat();
      return (
        <div class={`gallery-reel ${isWide ? "gallery-reel-wide" : ""}`} tabindex={0} data-reel>
          <div class="reel-strip">
            {[...round, ...round].map((photo, i) => <PhotoCard photo={photo} isCopy={i >= photos.length} />)}
          </div>
        </div>
      );
    }
    case "spotlight":
    case "stack":
      return (
        <div class="gallery-turns" data-turns={layout}>
          <div class={`gallery-${layout}`}>{photos.map((photo) => <PhotoCard photo={photo} />)}</div>
          {photos.length > 1 && (
            <div class="turns-nav">
              <button type="button" data-turn="-1" class="btn btn-circle btn-secondary" aria-label={m.previous}>
                <span aria-hidden="true">‹</span>
              </button>
              <span class="tabular-nums" data-turn-count />
              <button type="button" data-turn="1" class="btn btn-circle btn-secondary" aria-label={m.next}>
                <span aria-hidden="true">›</span>
              </button>
            </div>
          )}
        </div>
      );
  }
}

export function GalleryBlock(props: LayoutProps) {
  if (props.photos.length === 0) return null;
  return (
    <section id="gallery" data-reveal class="gallery flex flex-col gap-6" data-view-label={props.m.viewPhoto} data-close-label={props.m.close} data-previous-label={props.m.previous} data-next-label={props.m.next}>
      <PageHeading>{props.m.gallery}</PageHeading>
      <Photos {...props} />
    </section>
  );
}

const ON_ONE_PAGE = 4;

/** The gallery as slides or book pages: a few arranged together, one moving strip, or a page for each photo. */
export function galleryPages(props: LayoutProps): Child[] {
  const { layout, photos } = props;
  if (photos.length === 0) return [];
  if (layout === "spotlight" || layout === "stack") return photos.map((photo) => <div class={`photo-page photo-page-${layout}`}><PhotoCard photo={photo} /></div>);
  const size = layout === "reel" ? photos.length : ON_ONE_PAGE;
  return Array.from({ length: Math.ceil(photos.length / size) }, (_, i) => (
    <div class="photo-page gallery">
      <Photos {...props} photos={photos.slice(i * size, (i + 1) * size)} />
    </div>
  ));
}
