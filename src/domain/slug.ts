import { err, ok, type Result } from "../lib/result";

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,38})[a-z0-9]$/;
const RESERVED = new Set([
  "admin",
  "api",
  "app",
  "assets",
  "catalog",
  "dashboard",
  "demo",
  "harga",
  "health",
  "help",
  "katalog",
  "login",
  "logout",
  "pricing",
  "privacy",
  "refund",
  "register",
  "terms",
  "u",
  "webhooks",
  "www",
]);

export type SlugError = "invalid_format" | "reserved";

export function validateSlug(raw: string): Result<string, SlugError> {
  const slug = raw.trim().toLowerCase();
  if (!SLUG_PATTERN.test(slug) || slug.includes("--")) return err("invalid_format");
  if (RESERVED.has(slug)) return err("reserved");
  return ok(slug);
}
