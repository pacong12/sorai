import type { Db } from "../../db/client";
import { occasionSpec } from "../../domain/occasions";
import { type SlugError, validateSlug } from "../../domain/slug";
import { err, type Result } from "../../lib/result";
import { createPage, findTemplateId } from "./pages.repository";

export type CreatePageError = "invalid_input" | `slug_${SlugError}` | "slug_taken";
export type CreatePageInput = { userId: string; occasion: string; slug: string; now: string };

export async function createPageForUser(db: Db, input: CreatePageInput): Promise<Result<number, CreatePageError>> {
  const spec = occasionSpec(input.occasion);
  if (!spec) return err("invalid_input");
  const slug = validateSlug(input.slug);
  if (!slug.ok) return err(`slug_${slug.error}` as const);
  const templateId = await findTemplateId(db, input.occasion);
  if (templateId === undefined) return err("invalid_input");
  return createPage(db, {
    userId: input.userId,
    slug: slug.value,
    kind: spec.kind,
    occasion: input.occasion,
    templateId,
    title: spec.defaultTitle,
    now: input.now,
  });
}
