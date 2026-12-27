/** T-116: a free photo as the editor shows it before it is chosen. */
export type StockPhoto = { id: number; width: number; height: number; /** Who took it, and where it is on Pexels. */ by: string; url: string; alt: string; preview: string };
export const STOCK_PER_PAGE = 24;
export const MAX_STOCK_PAGE = 20;
export const STOCK_SITE = "https://www.pexels.com";
