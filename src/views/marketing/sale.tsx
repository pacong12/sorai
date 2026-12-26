import { saleDay } from "../../domain/discounts";
import type { Locale } from "../../i18n/locales";
import type { SiteMessages } from "../../i18n/site-messages";
import type { Sale } from "../../modules/discounts/discounts.repository";

/** T-098: the normal price, crossed out for the eye and named for a screen reader. */
export function NormalPrice({ price, m, class: extra = "" }: { price: string; m: SiteMessages; class?: string }) {
  return (
    <span class={`font-normal tabular-nums ${extra}`}>
      <span class="sr-only">{m.normalPrice}: </span>
      <s>{price}</s>{" "}
    </span>
  );
}

/** How much is off and until when. */
export function SaleNote({ sale, locale, m }: { sale: Sale | null; locale: Locale; m: SiteMessages }) {
  if (!sale) return null;
  return <p class="self-start rounded-full bg-accent px-5 py-2 text-lg font-bold text-accent-content">{m.sale(sale.percent, saleDay(sale.lastDay, locale))}</p>;
}
