/** T-105: what is counted per day. Visitors and views are of our own site; `guest_*` of all invitations and cards together. */
export const TRAFFIC_KINDS = ["visitors", "views", "guest_visitors", "guest_views", "page", "source", "country", "device", "bot"] as const;
export type TrafficKind = (typeof TRAFFIC_KINDS)[number];
/** In days; one day is the last 24 hours, hour by hour. */
export const TRAFFIC_PERIODS = [1, 7, 30, 90] as const;

/** Read from the request headers; an address of a person is not among them. */
export type Hit = { path: string; query: URLSearchParams; referer: string; userAgent: string; ownHost: string; country: string; secFetchDest: string };

const GUEST_PAGE = /^\/u\/[^/]+$/;
const SITE_PAGE = /^\/(pricing|wedding-planner|about|blog(\/[a-z0-9-]+)?|terms|refund|privacy|docs(\/[a-z0-9-]+)?|catalog(\/[a-z0-9_-]+){0,2})?$/;

/** Where a visit is counted. An invitation has no name here, because its address can hold the names of the couple; every other address, such as a private link, is not counted at all. */
export function areaOf(path: string, locales: readonly string[]): { area: "site"; page: string } | { area: "guest" } | null {
  if (GUEST_PAGE.test(path)) return { area: "guest" };
  const [, first = "", ...rest] = path.split("/");
  const page = locales.includes(first) ? `/${rest.join("/")}` : path;
  return SITE_PAGE.test(page) ? { area: "site", page } : null;
}

const META = "Meta (Facebook, Instagram, Threads)";
const NAMED_BOTS: readonly (readonly [RegExp, string])[] = [
  [/GPTBot|OAI-SearchBot|ChatGPT-User/i, "ChatGPT"],
  [/ClaudeBot|Claude-User|Claude-SearchBot|anthropic/i, "Claude"],
  [/PerplexityBot|Perplexity-User/i, "Perplexity"],
  [/Googlebot|Google-|GoogleOther|Storebot|AdsBot/i, "Google"],
  [/bingbot|BingPreview/i, "Bing"],
  [/Applebot/i, "Apple"],
  [/Amazonbot/i, "Amazon"],
  [/facebookexternalhit|meta-external|FacebookBot/i, META],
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

/** Meta's own network (AS32934; `whois -h whois.radb.net -- '-i origin AS32934'`). Its link checkers open a new post with the name of an ordinary phone; people who tap the link come from their own provider. */
const META_IPV4 = [
  "31.13.24.0/21", "31.13.64.0/18", "45.64.40.0/22", "57.141.0.0/19", "57.141.32.0/22", "57.144.0.0/14", "66.220.144.0/20", "69.63.176.0/20", "69.171.224.0/19", "74.119.76.0/22", "102.132.96.0/20",
  "103.4.96.0/22", "129.134.0.0/16", "147.75.208.0/20", "157.240.0.0/16", "163.70.128.0/17", "163.77.128.0/17", "173.252.64.0/18", "179.60.192.0/22", "185.60.216.0/22", "185.89.216.0/22", "204.15.20.0/22",
].map((range) => {
  const [start = "", bits] = range.split("/");
  return { start: ipv4Number(start), size: 2 ** (32 - Number(bits)) };
});
const META_IPV6 = /^(2401:db00|2620:0:1c[0-9a-f]{2}|2803:608[0-7]|2a03:288[01]|2a03:83e[0-3]):/i;

function ipv4Number(ip: string): number {
  return ip.split(".").reduce((sum, part) => sum * 256 + Number(part), 0);
}
function isFromMeta(ip: string): boolean {
  if (ip.includes(":")) return META_IPV6.test(ip);
  const address = ipv4Number(ip);
  return META_IPV4.some(({ start, size }) => address >= start && address < start + size);
}

/** The name of the program behind a visit, or null for a person. The address is only looked at, never kept. */
export function botName({ userAgent, secFetchDest, ip = "" }: Pick<Hit, "userAgent" | "secFetchDest"> & { ip?: string }): string | null {
  const named = NAMED_BOTS.find(([pattern]) => pattern.test(userAgent));
  if (named) return named[1];
  if (isFromMeta(ip)) return META;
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
