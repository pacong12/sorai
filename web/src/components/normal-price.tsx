import type { Currency } from "@domain/regions"
import { formatPrice, site } from "@/lib/i18n"

/** The price without the discount, crossed out; nothing while there is none. */
export function NormalPrice({ normal, now, currency }: { normal: number; now: number; currency: Currency }) {
  if (normal <= now) return null
  return (
    <span className="font-normal text-muted-foreground tabular-nums">
      <span className="sr-only">{site.normalPrice}: </span>
      <s>{formatPrice(normal, currency)}</s>{" "}
    </span>
  )
}
