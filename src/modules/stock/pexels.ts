import { z } from "zod";
import { STOCK_PER_PAGE, type StockPhoto } from "../../domain/stock";

/** T-116: free photos from Pexels (https://www.pexels.com/api/documentation). Its key never leaves the server. */
export type StockEnv = { PEXELS_API_KEY?: string };
export type OutsideFetch = (url: string, init?: RequestInit) => Promise<Response>;
export type StockFile = { bytes: Uint8Array; width: number; height: number };
export type Stock = {
  search: (query: string, page: number) => Promise<{ photos: StockPhoto[]; hasMore: boolean } | null>;
  /** The photo itself, large enough for a card; null when it is gone or cannot be reached. */
  download: (id: number) => Promise<StockFile | null>;
};

const API = "https://api.pexels.com/v1";
export const STOCK_IMAGES = "https://images.pexels.com";
/** Pexels allows 200 calls an hour for everyone together, so the same search is asked once. */
const KEPT_MS = 60 * 60 * 1000;
const KEPT_SEARCHES = 200;
const TIMEOUT_MS = 10_000;
/** What its "large2x" fits into. */
const LARGE = { width: 1880, height: 1300 };

const image = z.url().refine((url) => new URL(url).origin === STOCK_IMAGES);
const photoSchema = z.object({ id: z.number().int(), width: z.number().positive(), height: z.number().positive(), photographer: z.string(), url: z.url({ protocol: /^https$/, hostname: /(^|\.)pexels\.com$/ }), alt: z.string().nullish(), src: z.object({ medium: image, large2x: image }) });
const searchSchema = z.object({ photos: z.array(photoSchema), next_page: z.string().optional() });

export function stockFromEnv({ PEXELS_API_KEY: key }: StockEnv, request: OutsideFetch): Stock | null {
  if (!key) return null;
  const ask = async <S extends z.ZodType>(path: string, schema: S): Promise<z.infer<S> | null> => {
    const answer = await request(`${API}${path}`, { headers: { Authorization: key }, signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => null);
    if (!answer?.ok) return null;
    const parsed = schema.safeParse(await answer.json().catch(() => null));
    return parsed.success ? parsed.data : null;
  };
  return {
    async search(query, page) {
      const name = `${page} ${query.toLowerCase()}`;
      const kept = searches.get(name);
      if (kept && kept.until > Date.now()) return kept.found;
      const answer = await ask(`/search?${new URLSearchParams({ query, page: String(page), per_page: String(STOCK_PER_PAGE) })}`, searchSchema);
      if (!answer) return null;
      const found = { photos: answer.photos.map(({ id, width, height, photographer, url, alt, src }) => ({ id, width, height, by: photographer, url, alt: alt ?? "", preview: src.medium })), hasMore: answer.next_page !== undefined };
      const oldest = searches.keys().next().value;
      if (searches.size >= KEPT_SEARCHES && oldest !== undefined) searches.delete(oldest);
      searches.set(name, { until: Date.now() + KEPT_MS, found });
      return found;
    },
    async download(id) {
      const photo = await ask(`/photos/${id}`, photoSchema);
      if (!photo) return null;
      const file = await request(photo.src.large2x, { redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => null);
      if (!file?.ok) return null;
      const scale = Math.min(1, LARGE.width / photo.width, LARGE.height / photo.height);
      return { bytes: new Uint8Array(await file.arrayBuffer()), width: Math.round(photo.width * scale), height: Math.round(photo.height * scale) };
    },
  };
}

const searches = new Map<string, { until: number; found: { photos: StockPhoto[]; hasMore: boolean } }>();
