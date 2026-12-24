import { OCCASIONS, isOccasion, type Occasion, type PageKind } from "./occasions";
import type { TemplateTier } from "./themes";

export type PlanProblem = "free_plan_locked" | "price_out_of_range";
export type PriceBounds = { min: number; max: number };

/** The free plan is every new page's default, so it stays free and active; paid prices must be payable by the gateway. */
export function planProblem(plan: { isFree: boolean; priceIdr: number; isActive: boolean }, bounds: PriceBounds): PlanProblem | null {
  if (plan.isFree) return plan.priceIdr === 0 && plan.isActive ? null : "free_plan_locked";
  return plan.priceIdr >= bounds.min && plan.priceIdr <= bounds.max ? null : "price_out_of_range";
}

export type CatalogTemplate = { id: number; kind: PageKind; tier: TemplateTier; isActive: boolean; occasions: readonly string[] };

export function occasionsFitKind(kind: PageKind, occasions: readonly string[]): occasions is Occasion[] {
  return occasions.every((occasion) => isOccasion(occasion) && OCCASIONS[occasion].kind === kind);
}

/** A new page (free plan) takes an active free template for its occasion, so every occasion keeps one. */
export function uncoveredOccasions(templates: readonly CatalogTemplate[]): Occasion[] {
  const covered = new Set(templates.filter((template) => template.isActive && template.tier === "free").flatMap((template) => template.occasions));
  return Object.keys(OCCASIONS).filter((occasion): occasion is Occasion => isOccasion(occasion) && !covered.has(occasion));
}
