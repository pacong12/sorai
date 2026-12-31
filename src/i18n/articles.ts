import { en } from "./articles/en";
import { id } from "./articles/id";
import type { Look, Post } from "./articles/post";
import { posts01 } from "./articles/2027/01";
import { posts02 } from "./articles/2027/02";
import { posts03 } from "./articles/2027/03";
import { posts04 } from "./articles/2027/04";
import { posts05 } from "./articles/2027/05";
import { posts06 } from "./articles/2027/06";
import { posts07 } from "./articles/2027/07";
import { posts08 } from "./articles/2027/08";
import { posts09 } from "./articles/2027/09";
import { posts10 } from "./articles/2027/10";
import { posts11 } from "./articles/2027/11";
import { posts12 } from "./articles/2027/12";
import type { HelpBlock } from "./help-guides";
import type { Locale } from "./locales";

/** Besides the blocks of a guide: words to copy, and a way to another page of ours (its plain English path). */
export type ArticleBlock = HelpBlock | { sample: readonly [label: string, text: string] } | { link: readonly [path: string, label: string] };
export type ArticleSection = readonly [anchor: string, heading: string, blocks: readonly ArticleBlock[]];
export type Article = { title: string; intro: string; sections: readonly ArticleSection[] };
type FirstSlug = "wedding-invitation-wording" | "whatsapp-invitation-message" | "when-to-send-invitations" | "digital-or-printed-invitations";
export type ArticleTexts = {
  /** `heading` stands on the page; `title` is what a search result shows. */
  blog: { title: string; heading: string; intro: string; archive: string };
  about: Article;
  onThisPage: string;
  updated: string;
  /** Above the pictures of templates in an article. */
  designs: string;
  readNext: string;
  /** Those written before src/i18n/articles/2027. */
  articles: Record<FirstSlug, Article>;
};

/** English stays last: a page read in any other language is a copy of the last one. */
export const articleLanguages = ["id", "en"] as const satisfies readonly Locale[];
export type ArticleLanguage = (typeof articleLanguages)[number];

const FIRST_DAY = "2026-12-31";
const FIRST: readonly [FirstSlug, Look][] = [
  ["wedding-invitation-wording", "wedding/invitation-wayang"],
  ["whatsapp-invitation-message", "wedding/invitation-sealed-letter"],
  ["when-to-send-invitations", "birthday/invitation-balloon-party"],
  ["digital-or-printed-invitations", "wedding/invitation-bouquet"],
];

/** Every article, also those to come. Each is an address: /blog/<slug>. */
export const POSTS: readonly Post[] = [...FIRST.map(([slug, look]) => ({ slug, date: FIRST_DAY, look, id: id.articles[slug], en: en.articles[slug] })), ...posts01, ...posts02, ...posts03, ...posts04, ...posts05, ...posts06, ...posts07, ...posts08, ...posts09, ...posts10, ...posts11, ...posts12];

const NEWEST_FIRST = POSTS.toSorted((a, b) => b.date.localeCompare(a.date));
/** Those that are out at `now` (ISO, UTC), newest first. A day begins at 07.00 in Jakarta. Until then nobody can open or find an article. */
export const publishedPosts = (now: string): readonly Post[] => NEWEST_FIRST.filter(({ date }) => date <= now.slice(0, 10));

/** Other languages read the English words. */
export const articleTexts = (locale: Locale): { texts: ArticleTexts; language: ArticleLanguage } => (locale === "id" ? { texts: id, language: "id" } : { texts: en, language: "en" });

/** The names of both pages in the menus, which are in every language. */
const LINK_NAMES: Record<Locale, { about: string; blog: string }> = {
  id: { about: "Tentang kami", blog: "Blog" },
  en: { about: "About us", blog: "Blog" },
  ms: { about: "Tentang kami", blog: "Blog" },
  es: { about: "Quiénes somos", blog: "Blog" },
  pt: { about: "Sobre nós", blog: "Blog" },
  fr: { about: "À propos", blog: "Blog" },
  de: { about: "Über uns", blog: "Blog" },
  ar: { about: "من نحن", blog: "المدونة" },
  hi: { about: "हमारे बारे में", blog: "ब्लॉग" },
  zh: { about: "关于我们", blog: "博客" },
  ja: { about: "私たちについて", blog: "ブログ" },
  ko: { about: "회사 소개", blog: "블로그" },
};
export const articleLinkNames = (locale: Locale) => LINK_NAMES[locale];
