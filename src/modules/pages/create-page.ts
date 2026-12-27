import type { Db } from "../../db/client";
import { isOccasion, occasionSpec } from "../../domain/occasions";
import { ownFormats, type PageFormat } from "../../domain/page-formats";
import { tintOf } from "../../domain/theme-tints";
import { type SlugError, validateSlug } from "../../domain/slug";
import { err, type Result } from "../../lib/result";
import { createPage } from "./pages.repository";
import { defaultTitle } from "../../i18n/default-titles";
import type { Locale } from "../../i18n/locales";
import { listTemplateChoices } from "./template.repository";

export type CreatePageError = "invalid_input" | `slug_${SlugError}` | "slug_taken";
export type CreatePageInput = { userId: string; /** What the page is written in, until its owner picks another. */ locale: Locale; occasion: string; slug: string; /** Left out: the first format of the occasion. */ format?: PageFormat | undefined; /** Left out: the first free template. */ templateId?: number | undefined; /** One of the template's colors. */ tint?: string | undefined; now: string };

export async function createPageForUser(db: Db, input: CreatePageInput): Promise<Result<number, CreatePageError>> {
  const spec = occasionSpec(input.occasion);
  if (!spec || !isOccasion(input.occasion)) return err("invalid_input");
  const slug = validateSlug(input.slug);
  if (!slug.ok) return err(`slug_${slug.error}` as const);
  const template = (await listTemplateChoices(db, input.occasion)).find(({ id, tier }) => (input.templateId === undefined ? tier === "free" : id === input.templateId));
  const formats = ownFormats(input.occasion);
  const format = input.format ?? formats[0];
  if (!template || !format || !formats.includes(format)) return err("invalid_input");
  return createPage(db, {
    userId: input.userId,
    slug: slug.value,
    kind: spec.kind,
    occasion: input.occasion,
    templateId: template.id,
    tint: tintOf(template.theme, input.tint) ?? "",
    format,
    locale: input.locale,
    title: defaultTitle(input.locale, input.occasion),
    now: input.now,
  });
}
