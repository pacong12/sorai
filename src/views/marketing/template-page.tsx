import { brand } from "../../config/brand";
import { demoPath } from "../../domain/demo-path";
import { OCCASIONS, type Occasion } from "../../domain/occasions";
import { formatChoices, type PageFormat } from "../../domain/page-formats";
import type { Locale } from "../../i18n/locales";
import { searchTexts } from "../../i18n/search-texts";
import type { SiteMessages } from "../../i18n/site-messages";
import type { TemplateChoice } from "../../modules/pages/template.repository";
import type { Offer } from "../../modules/discounts/discounts.repository";
import { startingPrice, StartingNormalPrice } from "./catalog";
import { SaleNote } from "./sale";
import { SiteShell } from "./site-shell";
import { breadcrumbs } from "./structured-data";

export type TemplateView = "phone" | "desktop";
type TemplatePageProps = Offer & { occasion: Occasion; template: TemplateChoice; format: PageFormat; /** "desktop" still shows the phone's width on a small window. */ view: TemplateView; locale: Locale; m: SiteMessages };

const FRAME = "h-[min(88svh,64rem)] w-full rounded-3xl border-8 border-neutral bg-base-200 shadow-xl";

function Choices({ label, choices, class: extra = "" }: { label: string; choices: { name: string; href: string; isCurrent: boolean }[]; class?: string }) {
  return (
    <nav aria-label={label} class={`flex-col gap-2 ${extra}`}>
      <h2 class="font-semibold">{label}</h2>
      <ul class="flex flex-wrap gap-2">
        {choices.map(({ name, href, isCurrent }) => (
          <li>
            <a href={href} aria-current={isCurrent ? "true" : undefined} class="flex min-h-11 items-center rounded-full bg-base-200 px-4 font-medium hover:underline aria-[current]:bg-neutral aria-[current]:text-neutral-content">
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** One template with its demo, as wide as the page or in the width of a phone. */
export function TemplatePage({ occasion, template, format, view, prices, sale, locale, m }: TemplatePageProps) {
  const path = `/catalog/${occasion}/${template.code}`;
  const { kind } = OCCASIONS[occasion];
  const price = startingPrice(template, kind, prices, m, locale);
  const catalogTitle = searchTexts(locale).catalog[kind](m.occasions[occasion]);
  const about = searchTexts(locale).about[kind](price);
  const demo = demoPath(occasion, template.theme, format);
  const start = new URLSearchParams({ occasion, template: String(template.id), format });
  const title = `${m.seeDemo}: ${template.name}`;
  const linkTo = (to: PageFormat, on: TemplateView) => `${path}?format=${to}${on === "phone" ? "&view=phone" : ""}`;
  return (
    <SiteShell title={`${template.name}: ${catalogTitle} · ${brand.name}`} description={`${template.name}. ${about}`} locale={locale} m={m} path={path} structuredData={[breadcrumbs([{ name: catalogTitle, path: `/catalog/${occasion}` }, { name: template.name, path }], locale)]}>
      <div class="mx-auto flex w-full max-w-[110rem] flex-col gap-8 px-5 py-10 lg:px-8">
        <div class="flex flex-wrap items-end justify-between gap-6">
          <div class="flex flex-col gap-3">
            <a href={`/catalog/${occasion}`} class="link self-start py-2 font-medium">
              {catalogTitle}
            </a>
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
        <div class="flex flex-wrap justify-between gap-6">
          <Choices label={m.format} class="flex" choices={formatChoices(occasion).map((choice) => ({ name: m.formats[choice], href: linkTo(choice, view), isCurrent: choice === format }))} />
          <Choices label={m.screenSize} class="hidden lg:flex" choices={(["phone", "desktop"] as const).map((choice) => ({ name: m.screens[choice], href: linkTo(format, choice), isCurrent: choice === view }))} />
        </div>
        {/* A lazy frame that is not displayed never loads, so only the one for this window does. */}
        {view === "desktop" && <iframe title={title} src={demo} loading="lazy" class={`hidden lg:block ${FRAME}`} />}
        <iframe title={title} src={demo} loading="lazy" class={`max-w-108 self-center ${FRAME} ${view === "desktop" ? "lg:hidden" : ""}`} />
        <p class="max-w-prose opacity-80">{m.sampleNote}</p>
      </div>
    </SiteShell>
  );
}
