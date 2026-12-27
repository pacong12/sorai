import type { Locale } from "../../i18n/locales";
import type { SiteMessages } from "../../i18n/site-messages";
import { assetUrl } from "../../lib/assets";

/** Two real cards and an invitation from the editor, each in the visitor's language: public/assets/own-design/<card>-<locale>.webp. */
const CARDS = [
  ["party", "z-1 -me-6 -rotate-6"],
  ["elegant", "z-2 -translate-y-3"],
  ["eid", "z-1 -ms-6 rotate-6"],
] as const;

/** T-103, T-112: every card and invitation can also be drawn by its owner. */
export function OwnDesign({ locale, m }: { locale: Locale; m: SiteMessages }) {
  const { title, text, action } = m.ownDesign;
  return (
    <section class="overflow-hidden bg-base-200">
      <div class="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-2">
        <div class="flex flex-col items-start gap-6">
          <h2 class="font-display text-4xl font-bold tracking-tight text-balance sm:text-5xl">{title}</h2>
          <p class="max-w-prose text-lg leading-relaxed text-pretty">{text}</p>
          <a href="/app/register" class="btn btn-primary min-h-13 px-8 text-lg">
            {action}
          </a>
        </div>
        <div dir="ltr" aria-hidden="true" class="flex justify-center py-4">
          {CARDS.map(([card, place]) => (
            <img src={assetUrl(`/assets/own-design/${card}-${locale}.webp`)} alt="" loading="lazy" width="540" height="960" class={`w-[36%] max-w-56 rounded-xl shadow-xl ${place}`} />
          ))}
        </div>
      </div>
    </section>
  );
}
