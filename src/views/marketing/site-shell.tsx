import type { Child } from "hono/jsx";
import { brand } from "../../config/brand";
import { LOCALES, LOCALE_CODES, type Locale } from "../../i18n/locales";
import type { SiteMessages } from "../../i18n/site-messages";
import { Document } from "../layout";

type SiteShellProps = { title: string; description: string; children: Child; locale: Locale; m: SiteMessages; path: string; scripts?: string[] };

/** No-JS language menu: each option is a link that sets the remembered language. */
function LanguageMenu({ locale, m, path }: { locale: Locale; m: SiteMessages; path: string }) {
  return (
    <details class="dropdown dropdown-end">
      <summary class="btn btn-ghost btn-sm min-h-11 font-normal">
        <span class="sr-only">{m.language}: </span>
        {LOCALES[locale]}
      </summary>
      <ul class="menu dropdown-content z-10 mt-2 w-56 rounded-box border border-base-300 bg-base-100 p-2 text-base-content shadow-sm">
        {LOCALE_CODES.map((code) => (
          <li>
            <a href={`${path}?lang=${code}`} lang={code} hreflang={code} aria-current={code === locale ? "true" : undefined}>
              {LOCALES[code]}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Public marketing pages: indexable, translated, sharing the app's brand theme. */
export function SiteShell({ title, description, children, locale, m, path, scripts = [] }: SiteShellProps) {
  return (
    <Document title={title} description={description} scripts={scripts} lang={locale}>
      <header class="sticky top-0 z-20 border-b border-base-300 bg-base-100/95 backdrop-blur">
        <nav class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-2">
          <a href="/" class="font-display text-2xl font-bold tracking-tight text-primary">
            {brand.name}
          </a>
          <div class="flex flex-wrap items-center gap-1 text-sm">
            <LanguageMenu locale={locale} m={m} path={path} />
            <a href="/harga" class="btn btn-ghost btn-sm min-h-11 font-normal">
              {m.navPricing}
            </a>
            <a href="/app/login" class="btn btn-ghost btn-sm min-h-11 font-normal">
              {m.navLogin}
            </a>
          </div>
        </nav>
      </header>
      <main>{children}</main>
      <footer class="border-t border-base-300 bg-base-100">
        <div class="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-3 px-5 py-8 text-sm opacity-70">
          <span>{brand.name}</span>
          <a href={`mailto:${brand.supportEmail}`} class="link-hover">
            {brand.supportEmail}
          </a>
        </div>
      </footer>
    </Document>
  );
}
