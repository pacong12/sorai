import { OCCASIONS, isOccasion, type Occasion, type PageKind } from "./occasions";
import type { TemplateTier } from "./themes";

export type CatalogTemplate = { id: number; kind: PageKind; tier: TemplateTier; isActive: boolean; /** The ones it suits best; it is listed first there. */ occasions: readonly string[] };

export function occasionsFitKind(kind: PageKind, occasions: readonly string[]): occasions is Occasion[] {
  return occasions.every((occasion) => isOccasion(occasion) && OCCASIONS[occasion].kind === kind);
}

const PAGE_KINDS: readonly PageKind[] = ["invitation", "card"];

/** Every template serves all occasions of its kind, and a new page starts on a free one, so each kind keeps one. */
export function kindsWithoutFreeTemplate(templates: readonly CatalogTemplate[]): PageKind[] {
  return PAGE_KINDS.filter((kind) => !templates.some((template) => template.kind === kind && template.isActive && template.tier === "free"));
}

/** Migrations number their templates below this, so a later release never collides with one made by an admin. */
const FIRST_ADMIN_TEMPLATE_ID = 1000;

export function newTemplateKeys(kind: PageKind, name: string, usedIds: readonly number[]): { id: number; code: string } {
  const id = Math.max(FIRST_ADMIN_TEMPLATE_ID - 1, ...usedIds) + 1;
  const words = name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return { id, code: [kind === "invitation" ? "undangan" : "kartu", ...words, id].join("-") };
}
