import { OF_ONE_MOMENT } from "../../domain/design/samples";
import { OCCASIONS, type Occasion } from "../../domain/occasions";
import type { Locale } from "../../i18n/locales";
import { occasionGuide } from "../../i18n/occasion-guides";
import { searchTexts } from "../../i18n/search-texts";
import type { SiteMessages } from "../../i18n/site-messages";
import { sitePath } from "../../lib/languages";
import type { Offer } from "../../modules/discounts/discounts.repository";
import { Breadcrumb } from "./breadcrumb";
import { DesignPicture, type Designs, startingPrice, StartingNormalPrice } from "./catalog";
import { SaleNote } from "./sale";
import { pageTitle, SiteShell } from "./site-shell";
import { breadcrumbs } from "./structured-data";
import { FRAME } from "./template-page";

type DesignPageProps = Offer & { /** T-130: the other ways it can be read and opened, by the query of their demo. */ ways: readonly (readonly [query: string, name: string])[]; waysTitle: string; occasion: Occasion; designs: Designs; tile: Designs["tiles"][number]; locale: Locale; m: SiteMessages };

/** T-129: one design of the editor, with its demo. */
export function DesignPage({ ways, waysTitle, occasion, designs, tile, prices, sale, locale, m }: DesignPageProps) {
  const { kind } = OCCASIONS[occasion];
  const path = `/catalog/${occasion}/design-${tile.sample}`;
  const parent = { name: m.occasions[occasion], path: `/catalog/${occasion}` };
  const catalogTitle = searchTexts(locale).catalog[kind](m.occasions[occasion]);
  const price = startingPrice({ tier: "free" }, kind, prices, m, locale);
  const demo = `/demo/design/${occasion}/${tile.sample}`;
  const start = new URLSearchParams({ occasion, format: "canvas", design: tile.sample });
  const heading = "font-display text-3xl font-bold tracking-tight text-balance";
  const wordings = occasionGuide(locale, occasion).wordings;
  const at = designs.tiles.indexOf(tile);
  const wording = wordings[at % Math.max(wordings.length, 1)];
  const others = [...designs.tiles.slice(at + 1), ...designs.tiles.slice(0, at)].slice(0, 4);
  return (
    <SiteShell title={pageTitle(`${tile.name}: ${catalogTitle}`)} description={`${tile.name}: ${parent.name}. ${searchTexts(locale).about[kind](price)}`} locale={locale} m={m} path={path} styles={designs.styles} unlisted={!OF_ONE_MOMENT.includes(tile.sample)} structuredData={[breadcrumbs([parent, { name: tile.name, path }], locale)]}>
      <div class="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 lg:grid-cols-[1fr_27rem]">
        <div class="flex min-w-0 flex-col gap-8">
          <div class="flex flex-col gap-3">
            <Breadcrumb home={m.navHome} places={[parent]} current={tile.name} locale={locale} />
            <h1 class="font-display text-5xl font-extrabold tracking-tight text-balance sm:text-6xl">{tile.name}</h1>
            <p class="text-xl font-semibold">{catalogTitle}</p>
            <p class="text-xl font-semibold tabular-nums">
              <StartingNormalPrice template={{ tier: "free" }} kind={kind} sale={sale} locale={locale} m={m} />
              {price}
            </p>
            <SaleNote sale={sale} locale={locale} m={m} />
          </div>
          <p class="max-w-prose text-lg leading-relaxed text-pretty">{m.ownDesign.text}</p>
          <div class="flex flex-wrap gap-3">
            <a href={`/app/pages/new?${start}`} class="btn btn-primary min-h-13 px-8 text-lg">
              {m.useTemplate}
            </a>
            <a href={demo} target="_blank" rel="noopener" class="btn btn-ghost min-h-13 px-6 text-lg">
              {m.openFull}
            </a>
          </div>
          <div class="flex flex-col gap-2">
            <h2 class="font-semibold">{waysTitle}</h2>
            <ul class="flex flex-wrap gap-2">
              {ways.map(([query, name]) => (
                <li>
                  <a href={`${demo}?${query}`} target="_blank" rel="noopener" class="btn btn-outline min-h-11">
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          {wording && (
            <figure class="flex max-w-prose flex-col gap-3 rounded-2xl bg-base-200 p-6">
              <figcaption class="font-semibold">{wording[0]}</figcaption>
              <blockquote class="text-lg leading-relaxed text-pretty">{wording[1]}</blockquote>
            </figure>
          )}
        </div>
        <iframe title={`${m.seeDemo}: ${tile.name}`} src={demo} loading="lazy" class={`max-w-108 justify-self-center ${FRAME}`} />
      </div>
      {others.length > 0 && (
        <section class="bg-base-200">
          <div class="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-16">
            <h2 class={heading}>{catalogTitle}</h2>
            <ul class="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
              {others.map((other) => (
                <li>
                  <a href={sitePath(`/catalog/${occasion}/design-${other.sample}`, locale)} class="flex min-w-0 flex-col gap-2.5 font-medium underline-offset-4 hover:underline">
                    <DesignPicture tile={other} />
                    {other.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </SiteShell>
  );
}
