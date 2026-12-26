// Must match `triggers.crons` in wrangler.jsonc. Not in index.ts: a Worker's entry file may only export handlers.
export const DAILY_CRON = "0 18 * * *";
/** Cards that open in this minute (T-097). */
export const MINUTE_CRON = "* * * * *";
export const FREQUENT_CRON = "*/15 * * * *";
