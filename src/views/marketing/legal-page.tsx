import { brand } from "../../config/brand";
import { legalLanguages, legalTexts, type LegalPage } from "../../i18n/legal-texts";
import type { Locale } from "../../i18n/locales";
import type { SiteMessages } from "../../i18n/site-messages";
import { BAND, LEGAL_PATHS, pageTitle, SiteShell } from "./site-shell";

export function LegalPageView({ page, locale, m }: { page: LegalPage; locale: Locale; m: SiteMessages }) {
  const { texts, language } = legalTexts(locale);
  const { title, intro, sections } = texts[page]({ brand: brand.name, company: brand.company.name || texts.missingName, address: brand.company.address || texts.missingAddress, email: brand.supportEmail });
  const date = new Intl.DateTimeFormat(language, { dateStyle: "long", timeZone: "UTC" }).format(new Date(brand.legalDate));
  return (
    <SiteShell title={pageTitle(title)} description={intro} locale={locale} m={m} path={LEGAL_PATHS[page]} languages={legalLanguages}>
      {/* The words may be English on a page whose menus are not. */}
      <article lang={language} dir="ltr">
        <header class={BAND}>
          <div class="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-12">
            <h1 class="font-display text-4xl font-extrabold tracking-tight sm:text-6xl dark:text-secondary">{title}</h1>
            <p class="max-w-2xl text-lg leading-relaxed">{intro}</p>
            <p>
              {texts.updated} <time datetime={brand.legalDate}>{date}</time>
            </p>
          </div>
        </header>
        <div class="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-14">
          {language !== "id" && <p class="max-w-prose text-base-content/80">{texts.languageNote}</p>}
          {sections.map(([heading, blocks]) => (
            <section class="grid gap-3 md:grid-cols-[1fr_2fr] md:gap-10">
              <h2 class="font-display text-xl font-bold text-balance">{heading}</h2>
              <div class="flex max-w-prose flex-col gap-3 leading-relaxed">
                {blocks.map((block) =>
                  typeof block === "string" ? (
                    <p>{block}</p>
                  ) : (
                    <ul class="flex list-disc flex-col gap-2 ps-5">
                      {block.map((point) => (
                        <li>{point}</li>
                      ))}
                    </ul>
                  ),
                )}
              </div>
            </section>
          ))}
          <p>
            {texts.contact}:{" "}
            <a href={`mailto:${brand.supportEmail}`} class="link">
              {brand.supportEmail}
            </a>
          </p>
        </div>
      </article>
    </SiteShell>
  );
}
