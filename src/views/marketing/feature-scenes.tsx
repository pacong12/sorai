import type { Child } from "hono/jsx";
import { type Locale, LOCALES, textDirection } from "../../i18n/locales";
import { publicMessages } from "../../i18n/public-messages";
import type { SiteMessages } from "../../i18n/site-messages";
import { OCCASION_LOOKS, OccasionArt, type OccasionKey } from "./motifs";

type SceneProps = { locale: Locale; m: SiteMessages };

const TURNS = ["", "mini-1", "mini-2", "mini-3"];
const SHOWN_LANGUAGES: readonly Locale[] = ["en", "ja", "ar", "es"];
const PHOTOS: readonly (readonly [OccasionKey, string])[] = [["wedding", "[--tilt:-6deg]"], ["birthday", "mini-1 [--tilt:3deg]"], ["graduation", "mini-2 [--tilt:7deg]"]];
const BARS = ["h-3", "h-6 mini-1", "h-4 mini-2", "h-7 mini-3", "h-5 mini-4", "h-3 mini-5"];
/** Looks like a QR code and leads nowhere: 7 rows of 7. */
const QR = ["1110111", "1010101", "1110111", "0001010", "1110100", "1011011", "1110110"];

const Check = ({ class: extra }: { class: string }) => (
  <svg viewBox="0 0 24 24" class={`shrink-0 fill-none stroke-current ${extra}`} stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 13L10 18L19 7" />
  </svg>
);

const GreetingScene = ({ locale, m }: SceneProps) => (
  <div class="w-full max-w-56 rounded-xl bg-base-100 px-5 py-4 text-center">
    <p class="text-sm opacity-75">{publicMessages(locale).greetingCasual}</p>
    <div class="mini-stack grid text-xl font-bold text-primary">
      {m.sampleGuests.slice(0, 4).map((guest, index) => (
        <span class={TURNS[index]}>{guest}</span>
      ))}
    </div>
  </div>
);

const ReplyScene = ({ locale }: SceneProps) => (
  <div class="relative">
    <span class="mini-button flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-content">
      <Check class="mini-check size-5" />
      {publicMessages(locale).attending}
    </span>
    <span class="mini-press absolute start-1/2 top-1/2 -ms-4 -mt-4 size-8 rounded-full border-3 border-white bg-black/30" />
  </div>
);

const LanguageScene = () => (
  <div class="mini-stack grid place-items-center">
    {SHOWN_LANGUAGES.map((language, index) => (
      <span lang={language} dir={textDirection(language)} class={`flex flex-col items-center gap-1 text-center ${TURNS[index]}`}>
        <span class="rounded-full bg-primary px-4 py-1 text-sm font-semibold text-primary-content">{LOCALES[language]}</span>
        <span class="font-card text-2xl">{publicMessages(language).openInvitation}</span>
      </span>
    ))}
  </div>
);

const PhotoScene = () => (
  <div class="flex items-center gap-4">
    <div class="flex">
      {PHOTOS.map(([occasion, extra]) => (
        <div data-theme={OCCASION_LOOKS[occasion].theme} class={`mini-photo -me-4 w-20 overflow-hidden rounded-lg border-3 border-white shadow ${extra}`}>
          <OccasionArt occasion={occasion} />
        </div>
      ))}
    </div>
    <div class="ms-4 flex h-8 items-end gap-1">
      {BARS.map((bar) => (
        <span class={`mini-bar w-1.5 origin-bottom rounded-full bg-primary ${bar}`} />
      ))}
    </div>
  </div>
);

const GiftScene = ({ locale }: SceneProps) => (
  <div class="relative flex items-center gap-3 rounded-xl bg-base-100 py-3 ps-5 pe-3">
    <span dir="ltr" class="font-semibold tabular-nums">
      •••• 4821
    </span>
    <span class="mini-button flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-content">
      <Check class="mini-check size-4" />
      {publicMessages(locale).copy}
    </span>
    <span class="mini-press absolute end-8 top-1/2 -mt-4 size-8 rounded-full border-3 border-white bg-black/30" />
  </div>
);

const CheckInScene = ({ m }: SceneProps) => (
  <div class="flex items-center gap-4">
    <div class="relative rounded-lg bg-white p-2 text-black">
      <svg viewBox="0 0 7 7" class="size-20">
        {QR.flatMap((row, y) => [...row].map((cell, x) => cell === "1" && <rect x={x} y={y} width="1.02" height="1.02" />))}
      </svg>
      <span class="mini-scan absolute inset-x-0 h-1 rounded-full bg-primary" />
    </div>
    <span class="mini-scanned flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 font-semibold text-accent-content">
      <Check class="size-4" />
      {m.sampleGuests[0]}
    </span>
  </div>
);

/** In the order of `features` in src/i18n/site. */
const SCENES: readonly ((props: SceneProps) => Child)[] = [GreetingScene, ReplyScene, LanguageScene, PhotoScene, GiftScene, CheckInScene];

/** A few seconds of what the feature does. Decorative: the words are next to it. */
export function FeatureScene({ index, ...props }: SceneProps & { index: number }) {
  const Scene = SCENES[index];
  return Scene ? (
    <div data-mini aria-hidden="true" class="mb-3 flex h-36 items-center justify-center overflow-hidden rounded-2xl bg-base-200 px-4 text-base-content">
      <Scene {...props} />
    </div>
  ) : null;
}
