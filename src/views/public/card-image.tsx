import { encode } from "uqr";
import { brand } from "../../config/brand";
import { excerpt, PAPER_SIZES, type ImageShape } from "../../domain/card-image";
import { formatEventTime } from "../../domain/datetime";
import { contentOf } from "../../domain/occasion-content";
import type { PageTheme } from "../../domain/themes";
import { DEFAULT_LOCALE, isLocale } from "../../i18n/locales";
import { publicMessages } from "../../i18n/public-messages";
import { photoUrl } from "../../lib/photo-url";
import type { EventRow } from "../../modules/pages/page-content.repository";
import type { PageRow } from "../../modules/pages/pages.repository";
import { Document } from "../layout";
import { SCENE_LOOKS, SceneHangings, SceneStill } from "../scenes";
import { FramedPhoto } from "../scenes/body";

const MESSAGE_LENGTH = 280;
const OPENING_LENGTH = 150;
/** The part of the scene each shape shows; the ground is always at its foot. */
const VIEWS: Record<ImageShape, string> = { story: "-360 -760 720 1280", square: "-702 -884 1404 1404", a5: "-520 -939 1040 1459", a6: "-520 -922 1040 1442" };

/** Paper cannot be tapped, so a printed invitation carries its address as a code too. Always dark on white, which every phone reads. */
function AddressCode({ url }: { url: string }) {
  const { data, size } = encode(url, { border: 3 });
  const dots = data.flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : ""))).join("");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true" class="card-image-code">
      <rect width={size} height={size} fill="#ffffff" />
      <path d={dots} fill="#000000" />
    </svg>
  );
}

type CardImageProps = {
  page: Pick<PageRow, "kind" | "occasion" | "title" | "senderName" | "message" | "openingText" | "hiddenParts" | "locale" | "nameFont" | "tint">;
  theme: PageTheme;
  shape: ImageShape;
  photoKey: string | undefined;
  /** Only an event everyone may know about. */
  event: Pick<EventRow, "startsAt" | "endsAt" | "timezone" | "venueName"> | undefined;
  /** Printed on an invitation, so whoever gets the picture can still find the page. */
  url: string;
  showWatermark: boolean;
};

/** One still picture of a page. src/client/card-image.ts paints what stands here on a canvas, so it may only hold what that file can draw. */
export function CardImage({ page, theme, shape, photoKey, event, url, showWatermark }: CardImageProps) {
  const locale = isLocale(page.locale) ? page.locale : DEFAULT_LOCALE;
  const m = publicMessages(locale);
  const { cover, title } = SCENE_LOOKS[theme];
  const { frame } = contentOf(page.occasion).cover;
  const isCard = page.kind === "card";
  const text = isCard ? excerpt(page.message, MESSAGE_LENGTH) : page.hiddenParts.includes("opening") ? "" : excerpt(page.openingText, OPENING_LENGTH);
  return (
    <Document title={page.title || brand.name} theme={theme} tint={page.tint} lang={locale} noindex scripts={["/assets/card-image.js"]}>
      <main class={`card-image ${cover}`} data-body={theme} data-occasion={page.occasion} data-name-font={page.nameFont} data-shape={shape}>
        <SceneStill theme={theme} occasion={page.occasion} view={VIEWS[shape]} class="card-image-art" />
        <SceneHangings theme={theme} />
        <div class="card-image-words">
          {photoKey && <FramedPhoto theme={theme} shape={frame} src={photoUrl(photoKey)} alt="" size={frame === "wide" ? "card-image-wide" : ""} plain="" />}
          <div>
            <h1 class={`font-card ${title}`}>{page.title || page.senderName}</h1>
            {text && <p class="card-image-text">{text}</p>}
            <div class="card-image-details">
              {!isCard && PAPER_SIZES[shape] && <AddressCode url={url} />}
              <div>
                {event && (
                  <p class="card-image-event">
                    {formatEventTime(event.startsAt, event.timezone, event.endsAt, { locale, untilFinished: m.untilFinished }).split(" · ").map((line) => (
                      <>
                        <strong>{line}</strong>
                        <br />
                      </>
                    ))}
                    {event.venueName}
                  </p>
                )}
                {!isCard && (
                  <p class="card-image-link">
                    <bdi dir="ltr">{url.replace(/^https?:\/\//, "")}</bdi>
                  </p>
                )}
              </div>
            </div>
            {isCard && page.senderName && <p class="card-image-from">{m.from(page.senderName)}</p>}
            {showWatermark && <p class="card-image-link">{m.watermark}</p>}
          </div>
        </div>
      </main>
    </Document>
  );
}
