import { isLocale, type Locale, textDirection } from "../../i18n/locales";
import type { SiteMessages } from "../../i18n/site-messages";
import type { SiteReview } from "../../modules/reviews/reviews.repository";
import { OCCASION_LOOKS, OccasionArt } from "./motifs";

/** T-099: only what real customers wrote and agreed to show, in their own words and language. Without any there is no section. */
export function Reviews({ reviews, locale, m }: { reviews: readonly SiteReview[]; locale: Locale; m: SiteMessages }) {
  if (reviews.length === 0) return null;
  return (
    <section class="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-20">
      <h2 class="font-display text-4xl font-bold tracking-tight text-balance sm:text-5xl">{m.reviewsTitle}</h2>
      <div class="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
        {reviews.map((review) => {
          const language = isLocale(review.locale) ? review.locale : locale;
          return (
            <figure class="flex min-w-0 flex-col gap-5">
              <blockquote lang={language} dir={textDirection(language)} class="font-display text-xl leading-snug font-medium text-pretty [overflow-wrap:anywhere]">
                “{review.text}”
              </blockquote>
              <figcaption class="mt-auto flex items-center gap-3">
                <div data-theme={OCCASION_LOOKS[review.occasion].theme} class="w-18 shrink-0 overflow-hidden rounded-lg">
                  <OccasionArt occasion={review.occasion} />
                </div>
                <div class="min-w-0">
                  <bdi class="block font-semibold [overflow-wrap:anywhere]">{review.name}</bdi>
                  <span class="block opacity-80">{m.occasions[review.occasion]}</span>
                </div>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
