import type { Child } from "hono/jsx";
import { brand } from "../../config/brand";
import { articleLanguages, articleLinkNames, articleTexts, type Article, type ArticleBlock, type ArticleLanguage } from "../../i18n/articles";
import { occasionOf, type Post } from "../../i18n/articles/post";
import type { Occasion } from "../../domain/occasions";
import type { TemplateChoice } from "../../modules/pages/template.repository";
import { demoPath } from "../../domain/demo-path";
import type { Locale } from "../../i18n/locales";
import { siteMessages, type SiteMessages } from "../../i18n/site-messages";
import { sitePath } from "../../lib/languages";
import { Breadcrumb } from "./breadcrumb";
import { Block as GuideBlock, Header } from "./guides";
import { TemplateCover } from "./catalog";
import { OCCASION_LOOKS, OccasionArt } from "./motifs";
import { ABOUT_PATH, articlePath, BLOG_PATH, ClosingBand, pageTitle, SiteShell } from "./site-shell";
import { aboutPage, blogPosting, breadcrumbs, organization } from "./structured-data";

type PageProps = { locale: Locale; m: SiteMessages };

function Block({ block, locale }: { block: ArticleBlock; locale: Locale }) {
  if (typeof block === "object" && "sample" in block) {
    const [label, text] = block.sample;
    return (
      <figure class="flex flex-col gap-2 rounded-2xl bg-base-200 p-5">
        <figcaption class="text-base font-semibold">{label}</figcaption>
        <blockquote class="text-pretty">{text}</blockquote>
      </figure>
    );
  }
  if (typeof block === "object" && "link" in block) {
    const [path, label] = block.link;
    return (
      <a href={sitePath(path, locale)} class="link flex min-h-11 items-center self-start font-medium">
        {label}
      </a>
    );
  }
  return <GuideBlock block={block} />;
}

type Design = { occasion: Occasion; template: TemplateChoice };

/** Pictures of templates that suit the article. Each opens its demo. */
function DesignExamples({ designs, locale, m }: { designs: readonly Design[]; locale: Locale; m: SiteMessages }) {
  const { texts, language } = articleTexts(locale);
  const occasion = designs[0]?.occasion;
  if (!occasion) return null;
  return (
    <section class="flex flex-col gap-4">
      <h2 class="font-display text-2xl font-bold">{texts.designs}</h2>
      <ul class="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {designs.map(({ template }, index) => (
          <li class={index === 2 ? "max-sm:hidden" : ""}>
            <a href={demoPath(occasion, template.theme)} target="_blank" rel="noopener" class="group flex flex-col gap-2">
              <TemplateCover occasion={occasion} template={template} locale={language} />
              <span class="font-semibold">{template.name}</span>
              <span class="font-medium text-primary underline-offset-4 group-hover:underline">{siteMessages(language).seeDemo}</span>
            </a>
          </li>
        ))}
      </ul>
      <a href={sitePath(`/catalog/${occasion}`, locale)} class="link flex min-h-11 items-center self-start font-medium">
        {siteMessages(language).navCatalog}: {siteMessages(language).occasions[occasion]}
      </a>
    </section>
  );
}

function Sections({ sections, onThisPage, locale, children, pictures }: { sections: Article["sections"]; onThisPage: string; locale: Locale; /** Under the last section. */ children?: Child; /** After the first section. */ pictures?: Child }) {
  return (
    <div class="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1fr_2.5fr] md:gap-14">
      <nav aria-label={onThisPage} class="self-start md:sticky md:top-24">
        <p class="font-semibold">{onThisPage}</p>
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
        {sections.map(([anchor, heading, blocks], index) => (
          <>
            <section id={anchor} class="flex scroll-mt-24 flex-col gap-4 text-lg leading-relaxed">
              <h2 class="font-display text-2xl font-bold text-balance">{heading}</h2>
              {blocks.map((block) => (
                <Block block={block} locale={locale} />
              ))}
            </section>
            {index === 0 && pictures}
          </>
        ))}
        {children}
      </div>
    </div>
  );
}

const inWords = (date: string, language: ArticleLanguage, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(language, { ...options, timeZone: "UTC" }).format(new Date(date));

function ArticleList({ posts, locale }: { posts: readonly Post[]; locale: Locale }) {
  const { language } = articleTexts(locale);
  return (
    <ul class="grid gap-x-12 md:grid-cols-2">
      {posts.map((post) => (
        <li class="border-b border-base-content/15">
          <a href={sitePath(articlePath(post.slug), locale)} class="group grid h-full grid-cols-[6rem_1fr] items-start gap-5 py-6">
            <span aria-hidden="true" data-theme={OCCASION_LOOKS[occasionOf(post)].theme} class="overflow-hidden rounded-xl">
              <OccasionArt occasion={occasionOf(post)} />
            </span>
            <span class="flex flex-col gap-1">
              <h2 class="font-display text-2xl font-bold text-balance group-hover:underline group-hover:underline-offset-4">{post[language].title}</h2>
              <p class="leading-relaxed text-base-content/80">{post[language].intro}</p>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Every article by its title, month by month, so that readers and search engines reach the old ones too. */
function Archive({ posts, locale }: { posts: readonly Post[]; locale: Locale }) {
  const { texts, language } = articleTexts(locale);
  const months = [...new Set(posts.map(({ date }) => date.slice(0, 7)))];
  return (
    <section class="flex flex-col gap-8 pt-14">
      <h2 class="font-display text-3xl font-bold">{texts.blog.archive}</h2>
      {months.map((month) => (
        <div class="grid gap-x-12 gap-y-2 md:grid-cols-[1fr_3fr]">
          <h3 class="flex min-h-11 items-center self-start font-semibold">{inWords(`${month}-01`, language, { month: "long", year: "numeric" })}</h3>
          <ul class="grid gap-x-10 sm:grid-cols-2">
            {posts
              .filter(({ date }) => date.startsWith(month))
              .map((post) => (
                <li>
                  <a href={sitePath(articlePath(post.slug), locale)} class="flex min-h-11 items-center py-1 hover:underline">
                    {post[language].title}
                  </a>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export function AboutPage({ locale, m }: PageProps) {
  const { texts, language } = articleTexts(locale);
  const { title, intro, sections } = texts.about;
  return (
    <SiteShell title={title} description={intro} locale={locale} m={m} path={ABOUT_PATH} languages={articleLanguages} structuredData={[organization(), aboutPage(title, ABOUT_PATH, language), breadcrumbs([{ name: title, path: ABOUT_PATH }], language)]}>
      {/* The words may be English on a page whose menus are not. */}
      <article lang={language} dir="ltr">
        <Header title={title} intro={intro} />
        <Sections sections={sections} onThisPage={texts.onThisPage} locale={locale}>
          <a href={`mailto:${brand.supportEmail}`} class="link -mt-8 flex min-h-11 items-center self-start text-lg">
            {brand.supportEmail}
          </a>
        </Sections>
      </article>
      <ClosingBand m={m} locale={locale} />
    </SiteShell>
  );
}

const MOST_NEW = 12;

export function BlogPage({ posts, locale, m }: PageProps & { /** Those that are out, newest first. */ posts: readonly Post[] }) {
  const { texts, language } = articleTexts(locale);
  const { title, heading, intro } = texts.blog;
  return (
    <SiteShell title={pageTitle(title)} description={intro} locale={locale} m={m} path={BLOG_PATH} languages={articleLanguages} structuredData={[breadcrumbs([{ name: heading, path: BLOG_PATH }], language)]}>
      <div lang={language} dir="ltr">
        <Header title={heading} intro={intro} />
        <div class="mx-auto w-full max-w-6xl px-5 py-12">
          <ArticleList posts={posts.slice(0, MOST_NEW)} locale={locale} />
          {posts.length > MOST_NEW && <Archive posts={posts} locale={locale} />}
        </div>
      </div>
      <ClosingBand m={m} locale={locale} />
    </SiteShell>
  );
}

const MOST_NEXT = 4;

export function ArticlePage({ post, designs, posts, locale, m }: PageProps & { post: Post; designs: readonly Design[]; posts: readonly Post[] }) {
  const { texts, language } = articleTexts(locale);
  const { title, intro, sections } = post[language];
  const path = articlePath(post.slug);
  const blog = { name: articleLinkNames(language).blog, path: BLOG_PATH };
  const picture = designs[0] && `/catalog/${designs[0].occasion}/${designs[0].template.code}/card.png`;
  const at = posts.indexOf(post);
  // The ones right before it, not the newest: this way every article is linked from others.
  const next = [...posts.slice(at + 1), ...posts.slice(0, at)].slice(0, MOST_NEXT);
  return (
    <SiteShell title={pageTitle(title)} description={intro} locale={locale} m={m} path={path} languages={articleLanguages} {...(picture ? { shareImage: picture } : {})} structuredData={[organization(), blogPosting({ title, intro, path, date: post.date, picture }, language), breadcrumbs([blog, { name: title, path }], language)]}>
      <article lang={language} dir="ltr">
        <Header
          title={title}
          intro={intro}
          after={
            <p>
              {texts.updated} <time datetime={post.date}>{inWords(post.date, language, { dateStyle: "long" })}</time>
            </p>
          }
        >
          <Breadcrumb home={siteMessages(language).navHome} places={[blog]} current={title} locale={locale} />
        </Header>
        <Sections sections={sections} onThisPage={texts.onThisPage} locale={locale} pictures={<DesignExamples designs={designs} locale={locale} m={m} />} />
      </article>
      <aside lang={language} dir="ltr" class="mx-auto w-full max-w-6xl px-5 pb-16">
        <p class="font-semibold">{texts.readNext}</p>
        <ArticleList posts={next} locale={locale} />
      </aside>
      <ClosingBand m={m} locale={locale} />
    </SiteShell>
  );
}
