import { LEGAL_PAGES, type LegalPage } from "../../i18n/legal-texts";
import { raw } from "hono/html";
import type { Child } from "hono/jsx";
import { brand } from "../../config/brand";
import { DEFAULT_LOCALE, LOCALES, LOCALE_CODES, type Locale } from "../../i18n/locales";
import { articleLinkNames } from "../../i18n/articles";
import { plannerTexts } from "../../i18n/planner-texts";
import type { SiteMessages } from "../../i18n/site-messages";
import { languageLinks, sitePath } from "../../lib/languages";
import { Document } from "../layout";
import { OCCASION_LOOKS, OccasionArt, type OccasionKey } from "./motifs";
import { StartButtons } from "./pricing-table";
import type { StructuredData } from "./structured-data";

/** Moves the cards and small scenes of the marketing pages. */
export const LANDING_SCRIPT = "/assets/landing.js";

type SiteShellProps = { title: string; description: string; children: Child; locale: Locale; m: SiteMessages; path: string; scripts?: string[]; styles?: string[]; /** Only the languages this page is written in. */ languages?: readonly Locale[]; /** Readable, but left out of search results. */ unlisted?: boolean; shareImage?: string; structuredData?: readonly StructuredData[] };
type ChromeProps = { locale: Locale; m: SiteMessages; path: string };

/** Anchors on the landing page that the navigation and footer link to. */
export const SECTIONS = { occasions: "occasions", how: "how-it-works" } as const;

const pageLinks = (m: SiteMessages, locale: Locale) =>
  [
    [sitePath(`/#${SECTIONS.occasions}`, locale), m.occasionsTitle],
    [sitePath(`/#${SECTIONS.how}`, locale), m.howTitle],
    [sitePath("/catalog", locale), m.navCatalog],
    [sitePath("/pricing", locale), m.navPricing],
  ] as const;

export const GUIDES_PATH = "/docs";
export const PLANNER_PATH = "/wedding-planner";
export const ABOUT_PATH = "/about";
export const BLOG_PATH = "/blog";
export const articlePath = (slug: string) => `${BLOG_PATH}/${slug}`;

export const LEGAL_PATHS: Record<LegalPage, string> = { terms: "/terms", privacy: "/privacy", refund: "/refund" };

const legalLinks = (m: SiteMessages, locale: Locale) => LEGAL_PAGES.map((page) => [sitePath(LEGAL_PATHS[page], locale), m.legal[page]] as const);

const articleLinks = (locale: Locale) => [[sitePath(BLOG_PATH, locale), articleLinkNames(locale).blog] as const, [sitePath(ABOUT_PATH, locale), articleLinkNames(locale).about] as const];

/** What a buyer agrees to, next to the prices. */
export function LegalLinks({ m, locale }: { m: SiteMessages; locale: Locale }) {
  return (
    <ul class="flex flex-wrap gap-x-6 pt-4">
      {legalLinks(m, locale).map(([href, label]) => (
        <li>
          <a href={href} class="link flex min-h-11 items-center">
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}

// Cloudflare swaps email addresses for "[email protected]", which readers without scripts and reviewers cannot use.
const KEEP_EMAILS = raw("<!--email_off-->");
const KEEP_EMAILS_END = raw("<!--/email_off-->");

/** Marigold by day, deep plum by night. */
export const BAND = "bg-secondary text-secondary-content dark:bg-base-200 dark:text-base-content";

const popover = "dropdown-content z-10 mt-2 rounded-2xl bg-base-100 p-2 text-base-content shadow-xl dark:bg-base-300";

export function Wordmark({ locale }: { locale: Locale }) {
  return (
    <a href={sitePath("/", locale)} class="flex min-h-11 items-center gap-2 font-display text-2xl font-extrabold tracking-tight">
      {/* The mark of public/brand/logo.svg without its tile: a W that ends in a wren, carrying a letter. */}
      <svg viewBox="2 6 62 48" aria-hidden="true" class="h-8 w-auto fill-none">
        <path d="M7.2 9.5 19 48 31 29 43 48 49.3 22" stroke-width="9.8" stroke-linejoin="round" class="stroke-current" />
        <path d="M44.3 22.5C44.3 14.5 47.5 9.8 53 9.800c3.3 0 5.7 1.7 6.7 4.300l3.6-.6q1.1-.1.4.8l-3.5 3.700C59.8 23 57.5 26 53.2 27.500Z" class="fill-current" />
        <circle cx="54.3" cy="15.7" r="1.8" class="fill-secondary dark:fill-base-200" />
        <g transform="translate(-.5 -3.5) rotate(-6 31 18)">
          <rect x="21.5" y="11.5" width="19" height="13" rx="2.6" class="fill-primary" />
          <path d="M24.6 14.8 31 19.3 37.4 14.8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="stroke-secondary dark:stroke-base-200" />
        </g>
      </svg>
      {brand.name}
    </a>
  );
}

function LanguageLinks({ locale, path }: { locale: Locale; path: string }) {
  return (
    <>
      {LOCALE_CODES.map((code) => (
        <li>
          <a
            href={code === DEFAULT_LOCALE ? `${path}?lang=${code}` : sitePath(path, code)}
            lang={code}
            hreflang={code}
            aria-current={code === locale ? "true" : undefined}
            class="flex min-h-11 items-center rounded-xl px-3 whitespace-nowrap hover:underline aria-[current]:font-bold"
          >
            {LOCALES[code]}
          </a>
        </li>
      ))}
    </>
  );
}

/** No-JS language menu: each option is a link that sets the remembered language. The plain address follows the browser, so English says so (site-locale.ts). */
function LanguageMenu({ locale, m, path }: ChromeProps) {
  return (
    <details name="site-nav" class="dropdown dropdown-end max-md:static">
      <summary class="btn btn-ghost btn-square min-h-11 min-w-11">
        <svg viewBox="0 0 20 20" aria-hidden="true" class="size-5 fill-none stroke-current" stroke-width="1.6">
          <circle cx="10" cy="10" r="7.5" />
          <path d="M2.5 10H17.500M10 2.5C5.5 7 5.5 13 10 17.5C14.5 13 14.5 7 10 2.5Z" />
        </svg>
        <span class="sr-only">
          {m.language}: {LOCALES[locale]}
        </span>
      </summary>
      <ul class={`${popover} grid w-80 max-w-[calc(100vw-2.5rem)] grid-cols-2`}>
        <LanguageLinks locale={locale} path={path} />
      </ul>
    </details>
  );
}

/** Hidden until src/client/site-theme.ts runs, because it does nothing without it. */
function ThemeToggle({ m }: { m: SiteMessages }) {
  return (
    <button type="button" hidden data-theme-toggle aria-pressed="false" aria-label={m.darkMode} class="btn btn-ghost btn-square aria-pressed:border-transparent aria-pressed:bg-transparent min-h-11 min-w-11">
      <svg viewBox="0 0 20 20" aria-hidden="true" class="size-5 fill-none stroke-current" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path class="hidden dark:inline" d="M16.5 12A7 7 0 0 1 8 3.5A7 7 0 1 0 16.5 12Z" />
        <g class="dark:hidden">
          <circle cx="10" cy="10" r="3.5" />
          <path d="M10 1.5V3M10 17V18.5M1.5 10H3M17 10H18.5M4 4L5 5M15 15L16 16M4 16L5 15M15 5L16 4" />
        </g>
      </svg>
    </button>
  );
}

function SmallScreenMenu({ m, locale }: { m: SiteMessages; locale: Locale }) {
  return (
    <details name="site-nav" class="dropdown dropdown-end max-md:static lg:hidden">
      <summary class="btn btn-ghost btn-square min-h-11 min-w-11" aria-label="Menu">
        <svg viewBox="0 0 20 20" aria-hidden="true" class="size-6 fill-none stroke-current" stroke-width="2" stroke-linecap="round">
          <path d="M3 6H17M3 10H17M3 14H17" />
        </svg>
      </summary>
      <ul class={`${popover} w-60`}>
        {[...pageLinks(m, locale), [sitePath(PLANNER_PATH, locale), plannerTexts(locale).planner] as const, [sitePath(GUIDES_PATH, locale), m.navGuides] as const, ...articleLinks(locale), ["/app/login", m.navLogin] as const, ...legalLinks(m, locale)].map(([href, label]) => (
          <li>
            <a href={href} class="flex min-h-11 items-center rounded-xl px-3 font-medium">
              {label}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

const isWithin = (address: string, href: string) => address === href || address.startsWith(`${href}/`);

function SiteHeader({ locale, m, path }: ChromeProps) {
  return (
    <header class={`sticky top-0 z-20 ${BAND}`}>
      <nav class="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-5 py-3">
        <Wordmark locale={locale} />
        <ul class="flex items-center max-lg:hidden">
          {pageLinks(m, locale).map(([href, label]) => (
            <li>
              <a href={href} aria-current={isWithin(sitePath(path, locale), href) ? "page" : undefined} class="btn btn-ghost min-h-11 px-3 font-medium aria-[current]:border-transparent aria-[current]:bg-transparent aria-[current]:underline aria-[current]:underline-offset-4">
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div class="relative flex items-center gap-1">
          <a href="/app/login" class="btn btn-ghost min-h-11 px-3 font-medium max-lg:hidden">
            {m.navLogin}
          </a>
          <a href="/app/register" class="btn btn-neutral min-h-11 max-sm:hidden lg:max-xl:hidden dark:btn-secondary">
            {m.start}
          </a>
          <LanguageMenu locale={locale} m={m} path={path} />
          <ThemeToggle m={m} />
          <SmallScreenMenu m={m} locale={locale} />
        </div>
      </nav>
    </header>
  );
}

const CLOSING_ART: readonly OccasionKey[] = ["birthday_card", "eid_fitr", "wedding", "lunar_new_year", "thank_you", "new_year"];

/** Last call to action, on every marketing page right above the footer. */
export function ClosingBand({ m, locale }: { m: SiteMessages; locale: Locale }) {
  return (
    <section class={`overflow-hidden ${BAND}`}>
      <div class="mx-auto flex w-full max-w-4xl flex-col items-center gap-8 px-5 py-20 text-center">
        <h2 class="font-display text-4xl font-extrabold tracking-tight text-balance sm:text-6xl dark:text-secondary">{m.closingTitle}</h2>
        <StartButtons m={m} locale={locale} />
      </div>
      <div aria-hidden="true" class="grid grid-cols-3 md:grid-cols-6">
        {CLOSING_ART.map((key) => (
          <div data-lively data-theme={OCCASION_LOOKS[key].theme}>
            <OccasionArt occasion={key} />
          </div>
        ))}
      </div>
    </section>
  );
}

function SiteFooter({ locale, m, path }: ChromeProps) {
  const link = "flex min-h-11 items-center hover:underline";
  return (
    <footer class="bg-neutral text-neutral-content">
      <div class="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 md:grid-cols-[2fr_1fr] lg:grid-cols-[2fr_1fr_3fr]">
        <div class="flex flex-col gap-3">
          <Wordmark locale={locale} />
          <p class="max-w-xs leading-relaxed opacity-90">{m.description}</p>
          <a href={`mailto:${brand.supportEmail}`} class={`${link} self-start text-secondary`}>
            {brand.supportEmail}
          </a>
          <p class="max-w-xs text-sm leading-relaxed opacity-90">
            {m.runBy} <bdi>{brand.company.name}</bdi>, <bdi>{brand.company.address}</bdi>
          </p>
        </div>
        <ul class="grid grid-cols-2 content-start gap-x-6 md:grid-cols-1">
          {[...pageLinks(m, locale), [sitePath(PLANNER_PATH, locale), plannerTexts(locale).planner] as const, [sitePath(GUIDES_PATH, locale), m.navGuides] as const, ...articleLinks(locale), ["/app/login", m.navLogin] as const, ["/app/register", m.start] as const, ...legalLinks(m, locale)].map(([href, label]) => (
            <li>
              <a href={href} class={link}>
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div class="flex flex-col gap-1">
          <h2 class="flex min-h-11 items-center font-semibold">{m.language}</h2>
          <ul class="-mx-3 grid grid-cols-2 sm:grid-cols-3">
            <LanguageLinks locale={locale} path={path} />
          </ul>
        </div>
      </div>
    </footer>
  );
}

const TITLE_ROOM = 60;
/** Search results cut longer titles off, and show the name of the site on their own line anyway. */
export const pageTitle = (title: string): string => (title.length + brand.name.length + 3 <= TITLE_ROOM ? `${title} · ${brand.name}` : title);

/** Public marketing pages: indexable, translated, in their own colorful theme. */
export function SiteShell({ title, description, children, locale, m, path, scripts = [], styles = [], languages, unlisted = false, shareImage = "/brand/share.png", structuredData = [] }: SiteShellProps) {
  return (
    <Document title={title} description={description} scripts={scripts} styles={styles} headScript="/assets/site-theme.js" shareImage={shareImage} {...(unlisted ? { noindex: "follow" as const } : {})} lang={locale} theme="site" {...(unlisted ? {} : { links: languageLinks(path, locale, languages) })} structuredData={structuredData}>
      {KEEP_EMAILS}
      <div class="bg-base-100">
        <SiteHeader locale={locale} m={m} path={path} />
        <main>{children}</main>
        <SiteFooter locale={locale} m={m} path={path} />
      </div>
      {KEEP_EMAILS_END}
    </Document>
  );
}
