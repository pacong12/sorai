/** T-105: what is counted per day. Visitors and views are of our own site; `guest_*` of all invitations and cards together. */
export const TRAFFIC_KINDS = ["visitors", "views", "guest_visitors", "guest_views", "page", "source", "country", "device", "bot"] as const;
export type TrafficKind = (typeof TRAFFIC_KINDS)[number];
/** In days; one day is the last 24 hours, hour by hour. */
export const TRAFFIC_PERIODS = [1, 7, 30, 90] as const;

/** Read from the request headers; an address of a person is not among them. */
export type Hit = { path: string; query: URLSearchParams; referer: string; userAgent: string; ownHost: string; country: string; secFetchDest: string };

const GUEST_PAGE = /^\/u\/[^/]+$/;
const SITE_PAGE = /^\/(pricing|terms|refund|privacy|docs(\/[a-z0-9-]+)?|catalog(\/[a-z0-9_-]+){0,2})?$/;

/** Where a visit is counted. An invitation has no name here, because its address can hold the names of the couple; every other address, such as a private link, is not counted at all. */
export function areaOf(path: string, locales: readonly string[]): { area: "site"; page: string } | { area: "guest" } | null {
  if (GUEST_PAGE.test(path)) return { area: "guest" };
  const [, first = "", ...rest] = path.split("/");
  const page = locales.includes(first) ? `/${rest.join("/")}` : path;
  return SITE_PAGE.test(page) ? { area: "site", page } : null;
}

const NAMED_BOTS: readonly (readonly [RegExp, string])[] = [
  [/GPTBot|OAI-SearchBot|ChatGPT-User/i, "ChatGPT"],
  [/ClaudeBot|Claude-User|Claude-SearchBot|anthropic/i, "Claude"],
  [/PerplexityBot|Perplexity-User/i, "Perplexity"],
  [/Googlebot|Google-|GoogleOther|Storebot|AdsBot/i, "Google"],
  [/bingbot|BingPreview/i, "Bing"],
  [/Applebot/i, "Apple"],
  [/Amazonbot/i, "Amazon"],
  [/facebookexternalhit|meta-external|FacebookBot/i, "Meta (Facebook, Instagram, Threads)"],
  [/WhatsApp/i, "WhatsApp"],
  [/TelegramBot/i, "Telegram"],
  [/Twitterbot/i, "X"],
  [/YandexBot|Yandex/i, "Yandex"],
  [/Bytespider|TikTokSpider/i, "ByteDance (TikTok)"],
  [/AhrefsBot|SemrushBot|MJ12bot|DotBot|DataForSeo/i, "Alat SEO"],
];
const ANY_BOT = /bot|crawl|spider|slurp|preview|scan|monitor|headless|curl|wget|python|okhttp|axios|node|undici|go-http|java\/|libwww|http-?client|lighthouse|inspect/i;
/** From these versions on the browser says what it wants the answer for; a script that borrows its name does not. */
const TELLS_PURPOSE: readonly (readonly [RegExp, number])[] = [
  [/ Chrome\/(\d+)/, 80],
  [/ Firefox\/(\d+)/, 90],
];
const claimsToBeNewer = (userAgent: string) => TELLS_PURPOSE.some(([pattern, since]) => Number(pattern.exec(userAgent)?.[1] ?? 0) >= since);

/** The name of the program behind a visit, or null for a person. */
export function botName({ userAgent, secFetchDest }: Pick<Hit, "userAgent" | "secFetchDest">): string | null {
  const named = NAMED_BOTS.find(([pattern]) => pattern.test(userAgent));
  if (named) return named[1];
  if (!userAgent.startsWith("Mozilla/") || ANY_BOT.test(userAgent)) return "Bot lain";
  return secFetchDest === "" && claimsToBeNewer(userAgent) ? "Menyamar sebagai browser" : null;
}

const SOURCES: readonly (readonly [RegExp, string])[] = [
  [/producthunt/, "Product Hunt"],
  [/threads|barcelona/, "Threads"],
  [/instagram|^ig$/, "Instagram"],
  [/facebook|^fb$|(^|\.)fb\.(com|me)$/, "Facebook"],
  [/whatsapp|(^|\.)wa\.me$/, "WhatsApp"],
  [/tiktok/, "TikTok"],
  [/youtube|youtu\.be/, "YouTube"],
  [/chatgpt|openai/, "ChatGPT"],
  [/claude/, "Claude"],
  [/perplexity/, "Perplexity"],
  [/gemini\.google/, "Gemini"],
  [/mail\.google|\.gm$/, "Gmail"],
  [/(^|\.)google\./, "Google"],
  [/^google$|googlequicksearchbox/, "Google"],
  [/(^|\.)bing\.|^bing$/, "Bing"],
  [/duckduckgo/, "DuckDuckGo"],
  [/yandex/, "Yandex"],
  [/^twitter$|(^|\.)twitter\.com$|(^|\.)x\.com$|(^|\.)t\.co$|^x$/, "X"],
  [/linkedin|lnkd\.in/, "LinkedIn"],
  [/reddit/, "Reddit"],
  [/pinterest/, "Pinterest"],
  [/telegram|(^|\.)t\.me$/, "Telegram"],
  [/github/, "GitHub"],
];
const READABLE_SOURCE = /^[a-z0-9][a-z0-9._-]{0,59}$/;
export const DIRECT = "Langsung";
export const FROM_A_CARD = "Undangan dan kartu tamu";

const nameOfSource = (raw: string) => SOURCES.find(([pattern]) => pattern.test(raw))?.[1] ?? raw.replace(/^www\./, "");

/** Who sent the visitor: the link's own label first (`utm_source`, or the `ref` some sites add), then the site they came from. Never the full address they came from. */
export function sourceOf({ query, referer, ownHost }: Pick<Hit, "query" | "referer" | "ownHost">): string {
  const label = (query.get("utm_source") ?? query.get("ref") ?? "").trim().toLowerCase();
  if (READABLE_SOURCE.test(label)) return nameOfSource(label);
  const from = URL.parse(referer);
  if (!from) return DIRECT;
  if (from.host === ownHost) return from.pathname.startsWith("/u/") ? FROM_A_CARD : DIRECT;
  const host = from.hostname.toLowerCase();
  return READABLE_SOURCE.test(host) ? nameOfSource(host) : DIRECT;
}

export type Device = "phone" | "tablet" | "desktop";
export function deviceOf(userAgent: string): Device {
  if (/iPad|Tablet/i.test(userAgent) || (/Android/i.test(userAgent) && !/Mobile/i.test(userAgent))) return "tablet";
  return /Mobi|iPhone|Android/i.test(userAgent) ? "phone" : "desktop";
}

/** Two letters from Cloudflare; "" when it does not know, or for Tor (T1). */
export const countryOf = (raw: string): string => (/^[A-Z]{2}$/.test(raw) && raw !== "XX" ? raw : "");
