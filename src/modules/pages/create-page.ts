import type { Db } from "../../db/client";
import { occasionSpec } from "../../domain/occasions";
import { formatChoices, type PageFormat } from "../../domain/page-formats";
import { type SlugError, validateSlug } from "../../domain/slug";
import { err, type Result } from "../../lib/result";
import { createPage } from "./pages.repository";
import { listTemplateChoices } from "./template.repository";

export type CreatePageError = "invalid_input" | `slug_${SlugError}` | "slug_taken";
export type CreatePageInput = { userId: string; occasion: string; slug: string; /** Left out: the first format of the occasion. */ format?: PageFormat | undefined; /** Left out: the first free template. */ templateId?: number | undefined; now: string };

export async function createPageForUser(db: Db, input: CreatePageInput): Promise<Result<number, CreatePageError>> {
  const spec = occasionSpec(input.occasion);
  if (!spec) return err("invalid_input");
  const slug = validateSlug(input.slug);
  if (!slug.ok) return err(`slug_${slug.error}` as const);
  const templateId = (await listTemplateChoices(db, input.occasion)).find(({ id, tier }) => (input.templateId === undefined ? tier === "free" : id === input.templateId))?.id;
  const formats = formatChoices(input.occasion);
  const format = input.format ?? formats[0];
  if (templateId === undefined || !format || !formats.includes(format)) return err("invalid_input");
  return createPage(db, {
    userId: input.userId,
    slug: slug.value,
    kind: spec.kind,
    occasion: input.occasion,
    templateId,
    format,
    title: spec.defaultTitle,
    now: input.now,
  });
}
