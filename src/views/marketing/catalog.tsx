import { demoPath } from "../../domain/demo-path";
import { type Prices, themePrice } from "../../domain/billing";
import { OCCASIONS, isOccasion, type Occasion, type PageKind } from "../../domain/occasions";
import { type PageTheme, scenePicture } from "../../domain/themes";
import { type TintName, tintSpec, tintsOf } from "../../domain/theme-tints";
import { formatMoney } from "../../domain/money";
import { occasionGuide } from "../../i18n/occasion-guides";
import type { Locale } from "../../i18n/locales";
import { searchTexts } from "../../i18n/search-texts";
import { tintTexts } from "../../i18n/tint-names";
import type { SiteMessages } from "../../i18n/site-messages";
import { assetUrl } from "../../lib/assets";
import { sitePath } from "../../lib/languages";
import { demoTitle } from "../../modules/demo/demo-page";
import type { designTiles } from "../../modules/demo/design-demo";
import type { TemplateChoice } from "../../modules/pages/template.repository";
import type { Offer } from "../../modules/discounts/discounts.repository";
import { NormalPrice, SaleNote } from "./sale";
import { SCENE_LOOKS } from "../scenes";
import { CardMotion } from "../scenes/motion";
import { Faq } from "./faq";
import { OwnDesign } from "./own-design";
import { PlannerNote } from "./planner-page";
import { BAND, ClosingBand, LANDING_SCRIPT, pageTitle, SiteShell } from "./site-shell";
import { breadcrumbs, faqPage, templateList } from "./structured-data";

type CatalogProps = Offer & { occasion: Occasion; templates: readonly TemplateChoice[]; /** T-129: those of the editor made for this occasion. */ designs: Designs; locale: Locale; m: SiteMessages };
export type Designs = Awaited<ReturnType<typeof designTiles>>;
/** So many templates come before the designs. */
const TEMPLATES_FIRST = 4;

const occasionsOf = (kind: PageKind) => Object.keys(OCCASIONS).filter(isOccasion).filter((occasion) => OCCASIONS[occasion].kind === kind);

type Look = Pick<TemplateChoice, "tier" | "theme">;
/** For a page that is not tied to a template. */
export const FREE_LOOK: Look = { tier: "free", theme: "velvet" };
const leastFor = (look: Look, kind: PageKind, prices: Prices) => prices[kind] + themePrice(look, prices);

/** The same at the normal prices, crossed out while there is a sale. */
export function StartingNormalPrice({ template, kind, sale, locale, m }: { template: Look; kind: PageKind; sale: Offer["sale"]; locale: Locale; m: SiteMessages }) {
  const total = sale ? leastFor(template, kind, sale.normal) : 0;
  return sale && total > 0 ? <NormalPrice price={formatMoney(total, sale.normal.currency, locale)} m={m} /> : null;
}

/** The least a page with this template costs: the page itself, plus the theme when it is premium. */
export function startingPrice(template: Look, kind: PageKind, prices: Prices, m: SiteMessages, locale: Locale): string {
  const total = leastFor(template, kind, prices);
  return total === 0 ? m.free : m.priceFrom(formatMoney(total, prices.currency, locale));
}

/** The price of the cheapest template of a list. */
function cheapestPrice(templates: readonly TemplateChoice[], kind: PageKind, prices: Prices, m: SiteMessages, locale: Locale): string {
  const [cheapest = FREE_LOOK] = templates.toSorted((a, b) => themePrice(a, prices) - themePrice(b, prices));
  return startingPrice(cheapest, kind, prices, m, locale);
}

/** The occasions of one product; invitations and cards never share a row. */
function OccasionLinks({ label, kind, current, m, locale }: { locale: Locale; label: string; kind: PageKind; current: Occasion; m: SiteMessages }) {
  return (
    <nav aria-label={label} class="flex flex-col gap-2">
      <h2 class="font-semibold">{label}</h2>
      <ul class="flex flex-wrap gap-2">
        {occasionsOf(kind).map((occasion) => (
          <li>
            <a
              href={sitePath(`/catalog/${occasion}`, locale)}
              aria-current={occasion === current ? "page" : undefined}
              class="flex min-h-11 items-center rounded-full bg-base-100 px-4 font-medium text-base-content hover:underline aria-[current]:bg-primary aria-[current]:text-primary-content"
            >
              {m.occasions[occasion]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** A still cover with the occasion's own sample title, so each picture reads as a finished page. */
export function TemplateCover({ occasion, template, tint, locale }: { occasion: Occasion; template: TemplateChoice; tint?: string | undefined; locale: Locale }) {
  const { cover, title } = SCENE_LOOKS[template.theme];
  return (
    <div data-demo-box data-theme={template.theme} data-tint={tint} aria-hidden="true" class={`relative aspect-4/5 overflow-hidden rounded-2xl ${cover}`}>
      <img src={assetUrl(`/assets/scenes/${scenePicture(template.theme, occasion, tint)}.svg`)} alt="" loading="lazy" width="520" height="650" class="lively-picture absolute inset-x-0 bottom-0 size-full translate-y-[12%] object-cover" />
      <CardMotion theme={template.theme} />
      <p class={`absolute inset-x-0 top-[7%] z-1 px-4 text-center font-card text-2xl leading-tight text-balance ${title}`}>{demoTitle(occasion, locale)}</p>
    </div>
  );
}

export const TintDot = ({ theme, tint, class: size }: { theme: PageTheme; tint: string; class: string }) => (
  <svg viewBox="0 0 20 20" class={size} aria-hidden="true">
    <circle cx="10" cy="10" r="9.5" fill={tintSpec(theme, tint)?.dot} stroke="currentColor" stroke-opacity=".3" />
  </svg>
);

/** The colors a design comes in, when there is more than one. */
function TintRow({ theme, locale }: { theme: PageTheme; locale: Locale }) {
  const tints = tintsOf(theme);
  if (tints.length < 2) return null;
  const { label, names } = tintTexts(locale);
  return (
    <span role="img" aria-label={`${label}: ${tints.map((tint) => names[tint as TintName]).join(", ")}`} class="flex flex-wrap gap-1.5 py-1">
      {tints.map((tint) => (
        <TintDot theme={theme} tint={tint} class="size-4" />
      ))}
    </span>
  );
}

/** A whole card, a little smaller than the pictures beside it. */
export const DesignPicture = ({ tile }: { tile: Designs["tiles"][number] }) => (
  <div data-design-tile aria-hidden="true" class="grid aspect-4/5 place-items-center overflow-hidden rounded-2xl bg-base-300">
    <div class="w-[66%] overflow-hidden rounded-lg shadow-lg">{tile.picture}</div>
  </div>
);

type Guide = ReturnType<typeof occasionGuide>;

/** Wording to copy and a few tips, so the page also answers people who are still deciding what to write. */
function OccasionTips({ guide }: { guide: Guide }) {
  const heading = "font-display text-4xl font-bold tracking-tight text-balance";
  return (
    <section class="bg-base-200">
      <div class="mx-auto flex w-full max-w-6xl flex-col gap-12 px-5 py-16">
        <div class="flex flex-col gap-6">
          <h2 class={heading}>{guide.wordingTitle}</h2>
          <div class="grid gap-5 md:grid-cols-3">
            {guide.wordings.map(([label, words]) => (
              <figure class="flex min-w-0 flex-col gap-3 rounded-2xl bg-base-100 p-6">
                <figcaption class="font-semibold">{label}</figcaption>
                <blockquote class="text-lg leading-relaxed text-pretty">{words}</blockquote>
              </figure>
            ))}
          </div>
        </div>
        {guide.tips.length > 0 && (
          <div class="grid gap-6 md:grid-cols-[1fr_2fr]">
            <h2 class={heading}>{guide.labels.tips}</h2>
            <ul class="flex max-w-prose list-disc flex-col gap-3 ps-5 text-lg leading-relaxed">
              {guide.tips.map((tip) => (
                <li>{tip}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

const TemplateItem = ({ template, occasion, sale, prices, locale, m }: { template: TemplateChoice } & Pick<CatalogProps, "occasion" | "sale" | "prices" | "locale" | "m">) => {
  const { kind } = OCCASIONS[occasion];
  return (
    <li>
      <a href={sitePath(`/catalog/${occasion}/${template.code}`, locale)} data-lively data-demo={demoPath(occasion, template.theme)} class="group flex min-w-0 flex-col gap-2.5">
        <TemplateCover occasion={occasion} template={template} locale={locale} />
        <span class="flex flex-col">
          <span class="text-lg font-semibold">{template.name}</span>
          <span class="tabular-nums opacity-80">
            <StartingNormalPrice template={template} kind={kind} sale={sale} locale={locale} m={m} />
            {startingPrice(template, kind, prices, m, locale)}
          </span>
          <TintRow theme={template.theme} locale={locale} />
          <span class="font-medium text-primary underline-offset-4 group-hover:underline">{m.seeDemo}</span>
        </span>
      </a>
    </li>
  );
};

export function CatalogPage({ occasion, templates, designs, prices, sale, locale, m }: CatalogProps) {
  const { kind } = OCCASIONS[occasion];
  // "/catalog" shows the first occasion, so its address is that occasion's.
  const path = `/catalog/${occasion}`;
  const title = searchTexts(locale).catalog[kind](m.occasions[occasion]);
  const about = searchTexts(locale).about[kind](cheapestPrice(templates, kind, prices, m, locale));
  const guide = occasionGuide(locale, occasion);
  const item = { occasion, sale, prices, locale, m };
  const structuredData = [breadcrumbs([{ name: title, path }], locale), templateList(title, templates.map(({ name, code }) => ({ name, path: `${path}/${code}` })), locale), ...(guide.faq.length > 0 ? [faqPage(guide.faq)] : [])];
  return (
    <SiteShell title={pageTitle(title)} description={guide.intro} locale={locale} m={m} path={path} scripts={[LANDING_SCRIPT]} styles={designs.styles} structuredData={structuredData}>
      <section class={BAND}>
        <div class="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 pt-12 pb-14">
          <div class="flex flex-col gap-4">
            <h1 class="font-display text-5xl font-extrabold tracking-tight text-balance sm:text-6xl dark:text-secondary">{title}</h1>
            <p class="max-w-2xl text-lg leading-relaxed">
              {guide.intro} {about} {m.catalogIntro}
            </p>
          </div>
          <SaleNote sale={sale} locale={locale} m={m} />
          <OccasionLinks label={m.invitations} kind="invitation" current={occasion} m={m} locale={locale} />
          <OccasionLinks label={m.cards} kind="card" current={occasion} m={m} locale={locale} />
        </div>
      </section>
      <section class="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-14">
        <h2 class="font-display text-4xl font-bold tracking-tight">{m.occasions[occasion]}</h2>
        <ul class="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {templates.slice(0, TEMPLATES_FIRST).map((template) => (
            <TemplateItem template={template} {...item} />
          ))}
          {designs.tiles.map((tile) => (
            <li>
              <a href={sitePath(`/catalog/${occasion}/design-${tile.sample}`, locale)} class="group flex min-w-0 flex-col gap-2.5">
                <DesignPicture tile={tile} />
                <span class="flex flex-col">
                  <span class="text-lg font-semibold">{tile.name}</span>
                  <span class="tabular-nums opacity-80">
                    <StartingNormalPrice template={FREE_LOOK} kind={kind} sale={sale} locale={locale} m={m} />
                    {startingPrice(FREE_LOOK, kind, prices, m, locale)}
                  </span>
                  <span class="font-medium text-primary underline-offset-4 group-hover:underline">{m.seeDemo}</span>
                </span>
              </a>
            </li>
          ))}
          {templates.slice(TEMPLATES_FIRST).map((template) => (
            <TemplateItem template={template} {...item} />
          ))}
        </ul>
      </section>
      {occasion === "wedding" && <PlannerNote locale={locale} />}
      <OwnDesign locale={locale} m={m} />
      <OccasionTips guide={guide} />
      {guide.faq.length > 0 && <Faq title={guide.labels.questions} questions={guide.faq} />}
      <ClosingBand m={m} locale={locale} />
    </SiteShell>
  );
}
