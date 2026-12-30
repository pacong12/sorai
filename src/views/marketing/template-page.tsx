import type { Child } from "hono/jsx";
import { demoPath } from "../../domain/demo-path";
import { OCCASIONS, type Occasion } from "../../domain/occasions";
import { formatChoices, type PageFormat } from "../../domain/page-formats";
import { type TintName, tintsOf } from "../../domain/theme-tints";
import { tintTexts } from "../../i18n/tint-names";
import type { Locale } from "../../i18n/locales";
import { searchTexts } from "../../i18n/search-texts";
import type { SiteMessages } from "../../i18n/site-messages";
import type { TemplateChoice } from "../../modules/pages/template.repository";
import type { Offer } from "../../modules/discounts/discounts.repository";
import { sitePath } from "../../lib/languages";
import { occasionGuide } from "../../i18n/occasion-guides";
import { templateLanguages, templateTexts, type TemplateTexts } from "../../i18n/template-texts";
import { startingPrice, StartingNormalPrice, TemplateCover, TintDot } from "./catalog";
import { SaleNote } from "./sale";
import { Breadcrumb } from "./breadcrumb";
import { pageTitle, SiteShell } from "./site-shell";
import { breadcrumbs } from "./structured-data";

export type TemplateView = "phone" | "desktop";
type TemplatePageProps = Offer & { occasion: Occasion; /** Everything on offer for the occasion, this one included. */ templates: readonly TemplateChoice[]; template: TemplateChoice; format: PageFormat; /** Undefined for a design that comes in one color. */ tint: string | undefined; /** "desktop" still shows the phone's width on a small window. */ view: TemplateView; locale: Locale; m: SiteMessages };

export const FRAME = "h-[min(88svh,64rem)] w-full rounded-3xl border-8 border-neutral bg-base-200 shadow-xl";

function Choices({ label, choices, class: extra = "" }: { label: string; choices: { name: string; href: string; isCurrent: boolean; icon?: Child }[]; class?: string }) {
  return (
    <nav aria-label={label} class={`flex-col gap-2 ${extra}`}>
      <h2 class="font-semibold">{label}</h2>
      <ul class="flex flex-wrap gap-2">
        {choices.map(({ name, href, isCurrent, icon }) => (
          <li>
            <a href={href} aria-current={isCurrent ? "true" : undefined} class="flex min-h-11 items-center gap-2 rounded-full bg-base-200 px-4 font-medium hover:underline aria-[current]:bg-neutral aria-[current]:text-neutral-content">
              {icon}
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const DESCRIPTION_ROOM = 160;
/** As many whole sentences as a search result shows. */
function opening(text: string): string {
  const start = text.slice(0, DESCRIPTION_ROOM);
  return start.slice(0, start.lastIndexOf(".") + 1) || start;
}

const MOST_OTHERS = 4;

/** The words of this page: how the design moves, a text to begin with, and where to look next. */
function About({ occasion, template, templates, locale, texts }: { occasion: Occasion; template: TemplateChoice; templates: readonly TemplateChoice[]; locale: Locale; texts: TemplateTexts }) {
  const heading = "font-display text-3xl font-bold tracking-tight text-balance";
  const suited = templates.filter(({ suits }) => suits);
  const position = suited.findIndex(({ id }) => id === template.id);
  // Starting after this one, so that every design is linked from another and no two pages show the same row.
  const others = [...suited.slice(position + 1), ...suited.slice(0, Math.max(position, 0))].slice(0, MOST_OTHERS);
  const wordings = occasionGuide(locale, occasion).wordings;
  const wording = wordings[Math.max(position, 0) % Math.max(wordings.length, 1)];
  return (
    <section class="bg-base-200">
      <div class="mx-auto flex w-full max-w-6xl flex-col gap-12 px-5 py-16">
        <div class="grid gap-10 md:grid-cols-2">
          <div class="flex flex-col gap-4 text-lg leading-relaxed">
            <h2 class={heading}>{texts.about}</h2>
            <p>{texts.themes[template.theme]}</p>
            <p>{texts.everything}</p>
          </div>
          {wording && (
            <div class="flex flex-col gap-4">
              <h2 class={heading}>{texts.wording}</h2>
              <figure class="flex flex-col gap-3 rounded-2xl bg-base-100 p-6">
                <figcaption class="font-semibold">{wording[0]}</figcaption>
                <blockquote class="text-lg leading-relaxed text-pretty">{wording[1]}</blockquote>
              </figure>
            </div>
          )}
        </div>
        {others.length > 0 && (
          <div class="flex flex-col gap-6">
            <h2 class={heading}>{texts.more}</h2>
            <ul class="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
              {others.map((other) => (
                <li>
                  <a href={sitePath(`/catalog/${occasion}/${other.code}`, locale)} class="flex min-w-0 flex-col gap-2.5 font-medium underline-offset-4 hover:underline">
                    <TemplateCover occasion={occasion} template={other} locale={locale} />
                    {other.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/** One template with its demo, as wide as the page or in the width of a phone. */
export function TemplatePage({ occasion, templates, template, format, tint, view, prices, sale, locale, m }: TemplatePageProps) {
  const path = `/catalog/${occasion}/${template.code}`;
  const { kind } = OCCASIONS[occasion];
  const price = startingPrice(template, kind, prices, m, locale);
  const catalogTitle = searchTexts(locale).catalog[kind](m.occasions[occasion]);
  const about = searchTexts(locale).about[kind](price);
  const demo = demoPath(occasion, template.theme, format, tint);
  const start = new URLSearchParams({ occasion, template: String(template.id), format, ...(tint && { tint }) });
  const parent = { name: m.occasions[occasion], path: `/catalog/${occasion}` };
  const texts = templateTexts(locale);
  const isListed = template.suits && texts !== undefined;
  const title = `${m.seeDemo}: ${template.name}`;
  const linkTo = (to: PageFormat, on: TemplateView, color = tint) => `${sitePath(path, locale)}?${new URLSearchParams({ format: to, ...(on === "phone" && { view: on }), ...(color && { tint: color }) })}`;
  const colors = tintTexts(locale);
  return (
    <SiteShell title={pageTitle(`${template.name}: ${catalogTitle}`)} description={texts ? opening(`${m.occasions[occasion]}: ${texts.themes[template.theme]}`) : `${template.name}. ${about}`} locale={locale} m={m} path={path} languages={templateLanguages} unlisted={!isListed} shareImage={`${path}/card.png`} structuredData={[breadcrumbs([parent, { name: template.name, path }], locale)]}>
      <div class="mx-auto flex w-full max-w-[110rem] flex-col gap-8 px-5 py-10 lg:px-8">
        <div class="flex flex-wrap items-end justify-between gap-6">
          <div class="flex min-w-0 max-w-full flex-col gap-3">
            <Breadcrumb home={m.navHome} places={[parent]} current={template.name} locale={locale} />
            <h1 class="font-display text-5xl font-extrabold tracking-tight text-balance sm:text-6xl">{template.name}</h1>
            <p class="text-xl font-semibold tabular-nums">
              <StartingNormalPrice template={template} kind={kind} sale={sale} locale={locale} m={m} />
              {price}
            </p>
            <SaleNote sale={sale} locale={locale} m={m} />
          </div>
          <div class="flex flex-wrap gap-3">
            <a href={`/app/pages/new?${start}`} class="btn btn-primary min-h-13 px-8 text-lg">
              {m.useTemplate}
            </a>
            <a href={demo} target="_blank" rel="noopener" class="btn btn-ghost min-h-13 px-6 text-lg">
              {m.openFull}
            </a>
          </div>
        </div>
        {tint && <Choices label={colors.label} class="flex" choices={tintsOf(template.theme).map((choice) => ({ name: colors.names[choice as TintName], href: linkTo(format, view, choice), isCurrent: choice === tint, icon: <TintDot theme={template.theme} tint={choice} class="size-5" /> }))} />}
        <div class="flex flex-wrap justify-between gap-6">
          <Choices label={m.format} class="flex" choices={formatChoices(occasion).map((choice) => ({ name: m.formats[choice], href: linkTo(choice, view), isCurrent: choice === format }))} />
          <Choices label={m.screenSize} class="hidden lg:flex" choices={(["phone", "desktop"] as const).map((choice) => ({ name: m.screens[choice], href: linkTo(format, choice), isCurrent: choice === view }))} />
        </div>
        {/* A lazy frame that is not displayed never loads, so only the one for this window does. */}
        {view === "desktop" && <iframe title={title} src={demo} loading="lazy" class={`hidden lg:block ${FRAME}`} />}
        <iframe title={title} src={demo} loading="lazy" class={`max-w-108 self-center ${FRAME} ${view === "desktop" ? "lg:hidden" : ""}`} />
        <p class="max-w-prose opacity-80">{m.sampleNote}</p>
      </div>
      {texts && <About occasion={occasion} template={template} templates={templates} locale={locale} texts={texts} />}
    </SiteShell>
  );
}
