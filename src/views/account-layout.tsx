import type { Child } from "hono/jsx";
import { brand } from "../config/brand";
import type { Locale } from "../i18n/locales";
import { siteMessages } from "../i18n/site-messages";
import { Document } from "./layout";
import { OCCASION_LOOKS, OccasionArt, type OccasionKey } from "./marketing/motifs";
import { BAND, Wordmark } from "./marketing/site-shell";

const ART: readonly OccasionKey[] = ["wedding", "eid_fitr", "birthday", "lunar_new_year", "graduation", "thank_you"];

/** Same split screen as the login page in the React app (web/src/app/auth-layout.tsx). */
export function AccountLayout({ locale, title, subtitle, children }: { locale: Locale; title: string; subtitle: string; children: Child }) {
  return (
    <Document title={`${title} · ${brand.name}`} lang={locale} noindex theme="site" headScript="/assets/site-theme.js">
      <div class="grid min-h-dvh bg-base-100 lg:grid-cols-2">
        <main class="flex flex-col px-5 py-4">
          <Wordmark locale={locale} />
          <div class="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 py-12">
            <div class="flex flex-col gap-2">
              <h1 class="font-display text-4xl font-extrabold tracking-tight text-balance">{title}</h1>
              <p class="leading-relaxed">{subtitle}</p>
            </div>
            {children}
          </div>
        </main>
        <aside aria-hidden="true" class={`hidden flex-col justify-center gap-10 p-12 lg:flex ${BAND}`}>
          <p class="mx-auto w-full max-w-lg font-display text-5xl leading-[1.05] font-extrabold tracking-tight text-balance dark:text-secondary">{siteMessages(locale).tagline}</p>
          <div class="mx-auto grid w-full max-w-lg grid-cols-2 gap-4">
            {ART.map((key) => (
              <div data-theme={OCCASION_LOOKS[key].theme} class="overflow-hidden rounded-2xl">
                <OccasionArt occasion={key} />
              </div>
            ))}
          </div>
        </aside>
      </div>
    </Document>
  );
}
