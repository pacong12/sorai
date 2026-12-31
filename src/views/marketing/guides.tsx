import type { Child } from "hono/jsx";
import { brand } from "../../config/brand";
import { HELP_TOPICS, helpLanguageFor, helpLanguages, helpTexts, type HelpBlock, type HelpTopic } from "../../i18n/help-guides";
import type { Locale } from "../../i18n/locales";
import { howToPay, siteMessages, type SiteMessages } from "../../i18n/site-messages";
import { sitePath } from "../../lib/languages";
import { Breadcrumb } from "./breadcrumb";
import { BAND, ClosingBand, GUIDES_PATH, pageTitle, SiteShell } from "./site-shell";
import { breadcrumbs } from "./structured-data";

type GuidesProps = { canPayDollars: boolean; locale: Locale; m: SiteMessages };

const pathOf = (topic: HelpTopic) => `${GUIDES_PATH}/${topic}`;

function textsFor({ locale, canPayDollars }: GuidesProps) {
  const language = helpLanguageFor(locale);
  return { language, texts: helpTexts(language, { howToPay: howToPay(language, canPayDollars) }) } as const;
}

/** "Choose *Save*" shows Save the way it stands on the screen. */
function Marked({ text }: { text: string }): Child {
  return <>{text.split("*").map((part, index) => (index % 2 === 1 ? <strong class="font-semibold">{part}</strong> : part))}</>;
}

export function Block({ block }: { block: HelpBlock }) {
  if (typeof block === "string") {
    return (
      <p>
        <Marked text={block} />
      </p>
    );
  }
  const isOrdered = "steps" in block;
  const List = isOrdered ? "ol" : "ul";
  return (
    <List class={`flex flex-col gap-2 ps-6 ${isOrdered ? "list-decimal marker:font-semibold" : "list-disc"}`}>
      {(isOrdered ? block.steps : block.points).map((item) => (
        <li class="ps-1">
          <Marked text={item} />
        </li>
      ))}
    </List>
  );
}

export function Header({ title, intro, children, after }: { title: string; intro: string; children?: Child; /** Below the introduction. */ after?: Child }) {
  return (
    <header class={BAND}>
      <div class="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-12">
        {children}
        <h1 class="font-display text-4xl font-extrabold tracking-tight text-balance sm:text-6xl dark:text-secondary">{title}</h1>
        <p class="max-w-2xl text-lg leading-relaxed">{intro}</p>
        {after}
      </div>
    </header>
  );
}

/** Every guide, in the order somebody making a page needs them. */
export function GuidesPage(props: GuidesProps) {
  const { locale, m } = props;
  const { language, texts } = textsFor(props);
  return (
    <SiteShell title={pageTitle(texts.title)} description={texts.intro} locale={locale} m={m} path={GUIDES_PATH} languages={helpLanguages} structuredData={[breadcrumbs([{ name: texts.title, path: GUIDES_PATH }], language)]}>
      {/* The words may be English on a page whose menus are not. */}
      <article lang={language} dir="ltr">
        <Header title={texts.title} intro={texts.intro} />
        <ol class="mx-auto grid w-full max-w-6xl gap-x-12 px-5 py-12 md:grid-cols-2">
          {HELP_TOPICS.map((topic) => (
            <li class="border-b border-base-content/15">
              <a href={sitePath(pathOf(topic), locale)} class="group flex h-full flex-col gap-1 py-6">
                <h2 class="font-display text-2xl font-bold group-hover:underline group-hover:underline-offset-4">{texts.guides[topic].title}</h2>
                <p class="leading-relaxed text-base-content/80">{texts.guides[topic].intro}</p>
              </a>
            </li>
          ))}
        </ol>
      </article>
      <ClosingBand m={m} locale={locale} />
    </SiteShell>
  );
}

function Neighbour({ topic, locale, label, title, isNext }: { topic: HelpTopic; locale: Locale; label: string; title: string; isNext?: boolean }) {
  return (
    <a href={sitePath(pathOf(topic), locale)} rel={isNext ? "next" : "prev"} class={`group flex min-h-11 flex-col ${isNext ? "sm:col-start-2 sm:text-end" : ""}`}>
      <span class="text-sm text-base-content/70">{label}</span>
      <span class="font-semibold group-hover:underline">{title}</span>
    </a>
  );
}

export function GuidePage({ topic, ...props }: GuidesProps & { topic: HelpTopic }) {
  const { locale, m } = props;
  const { language, texts } = textsFor(props);
  const { title, intro, sections } = texts.guides[topic];
  const position = HELP_TOPICS.indexOf(topic);
  const previous = HELP_TOPICS[position - 1];
  const next = HELP_TOPICS[position + 1];
  const places = [
    { name: texts.title, path: GUIDES_PATH },
    { name: title, path: pathOf(topic) },
  ];
  return (
    <SiteShell title={pageTitle(title)} description={intro} locale={locale} m={m} path={pathOf(topic)} languages={helpLanguages} structuredData={[breadcrumbs(places, language)]}>
      <article lang={language} dir="ltr">
        <Header title={title} intro={intro}>
          <Breadcrumb home={siteMessages(language).navHome} places={[{ name: siteMessages(language).navGuides, path: GUIDES_PATH }]} current={title} locale={locale} />
        </Header>
        <div class="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1fr_2.5fr] md:gap-14">
          <nav aria-label={texts.onThisPage} class="self-start md:sticky md:top-24">
            <p class="font-semibold">{texts.onThisPage}</p>
            <ul class="pt-1">
              {sections.map(([anchor, heading]) => (
                <li>
                  <a href={`#${anchor}`} class="flex min-h-11 items-center hover:underline">
                    {heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div class="flex min-w-0 max-w-prose flex-col gap-12">
            {sections.map(([anchor, heading, blocks]) => (
              <section id={anchor} class="flex scroll-mt-24 flex-col gap-4 text-lg leading-relaxed">
                <h2 class="font-display text-2xl font-bold text-balance">{heading}</h2>
                {blocks.map((block) => (
                  <Block block={block} />
                ))}
              </section>
            ))}
            <section class="flex flex-col gap-1 rounded-2xl bg-base-200 p-5">
              <h2 class="font-semibold">{texts.stuck}</h2>
              <p>{texts.write}</p>
              <a href={`mailto:${brand.supportEmail}`} class="link flex min-h-11 items-center self-start">
                {brand.supportEmail}
              </a>
            </section>
            <div class="grid gap-4 border-t border-base-content/15 pt-6 sm:grid-cols-2">
              {previous && <Neighbour topic={previous} locale={locale} label={texts.previous} title={texts.guides[previous].title} />}
              {next && <Neighbour topic={next} locale={locale} label={texts.next} title={texts.guides[next].title} isNext />}
            </div>
          </div>
        </div>
      </article>
    </SiteShell>
  );
}
