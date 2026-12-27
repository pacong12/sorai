import { type BillItem, chargedPhotos, INCLUDED_PHOTOS, INCLUDED_RECIPIENTS } from "../../domain/billing";
import { formatMoney } from "../../domain/money";
import type { Locale } from "../../i18n/locales";
import { sitePath } from "../../lib/languages";
import type { SiteMessages } from "../../i18n/site-messages";
import type { Offer } from "../../modules/discounts/discounts.repository";
import { NormalPrice } from "./sale";

type Copy = Offer & { /** Whether pages can have a domain of their own here. */ hasDomains: boolean; m: SiteMessages; locale: Locale };

const EXTRAS: readonly BillItem[] = ["photo", "video", "music", "theme", "recipients", "checkin", "album", "domain"];
type Line = readonly [code: BillItem, quantity: number];
/** A wedding most couples would recognise, added up with today's prices. */
const EXAMPLE: readonly Line[] = [["invitation", 1], ["photo", 12], ["music", 1], ["checkin", 1]];
const CHARGED = EXAMPLE.map(([code, quantity]): Line => [code, code === "photo" ? chargedPhotos(quantity) : quantity]);

/** Prices come from the same table as the bill, so this page never disagrees with checkout. */
export function PricingTable({ hasDomains, prices, sale, m, locale }: Copy) {
  const money = (amount: number) => formatMoney(amount, prices.currency, locale);
  const price = (code: BillItem, quantity = 1) => (prices[code] === 0 ? m.free : money(prices[code] * quantity));
  /** The normal price of the same things, while there is a sale. */
  const normal = (items: readonly Line[], extra?: string) => {
    const total = items.reduce((sum, [code, quantity]) => sum + (sale?.normal[code] ?? 0) * quantity, 0);
    return total > 0 && <NormalPrice price={money(total)} m={m} {...(extra ? { class: extra } : {})} />;
  };
  const total = money(CHARGED.reduce((sum, [code, quantity]) => sum + prices[code] * quantity, 0));
  return (
    <div data-bill data-currency={prices.currency} class="grid gap-4 lg:grid-cols-3">
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        {([["invitation", m.kindInvitation], ["card", m.kindCard]] as const).map(([code, name]) => (
          <article class="flex min-w-0 flex-col gap-2 rounded-2xl bg-primary p-6 text-primary-content">
            <h3 class="font-display text-xl font-bold">{name}</h3>
            <p class="font-display text-4xl font-extrabold tabular-nums">
              {normal([[code, 1]], "block text-xl")}
              {price(code)}
            </p>
            <p class="text-sm">{m.oneTime}</p>
            <p class="mt-auto pt-3 text-sm">
              {m.recipientsIncluded(INCLUDED_RECIPIENTS)} {m.forever}
            </p>
          </article>
        ))}
      </div>
      <article class="flex min-w-0 flex-col gap-4 rounded-2xl bg-base-100 p-6 ring-1 ring-base-300">
        <h3 class="font-display text-xl font-bold">{m.extrasTitle}</h3>
        <dl class="flex flex-col divide-y divide-base-300">
          {EXTRAS.filter((code) => code !== "domain" || hasDomains).map((code) => (
            <div data-bill-extra={code} class="flex items-baseline justify-between gap-4 py-3">
              <dt class="min-w-0">
                {m.billItems[code]}
                {code === "photo" && prices.photo > 0 && <span class="block text-sm">{m.photosIncluded(INCLUDED_PHOTOS)}</span>}
              </dt>
              <dd class="shrink-0 text-end font-bold tabular-nums">
                {normal([[code, 1]])}
                {code === "photo" && prices.photo > 0 ? m.perPhoto(price("photo")) : price(code)}
              </dd>
            </div>
          ))}
        </dl>
      </article>
      <article data-bill-example class="flex min-w-0 flex-col gap-4 rounded-2xl bg-base-100 p-6 ring-1 ring-base-300">
        <h3 class="font-display text-xl font-bold">{m.exampleTitle}</h3>
        <dl class="flex flex-col divide-y divide-base-300">
          {EXAMPLE.map(([code, quantity], index) => {
            const charged = CHARGED[index]?.[1] ?? quantity;
            return (
              <div data-bill-line={code} data-amount={prices[code] * charged} class="flex items-baseline justify-between gap-4 py-3">
                <dt class="min-w-0">
                  {m.billItems[code]}
                  {quantity > 1 && <bdi class="tabular-nums"> × {quantity}</bdi>}
                  {charged < quantity && prices[code] > 0 && <span class="block text-sm">{m.photosIncluded(INCLUDED_PHOTOS)}</span>}
                </dt>
                <dd class="shrink-0 tabular-nums">{price(code, charged)}</dd>
              </div>
            );
          })}
          <div class="flex items-baseline justify-between gap-4 py-3 text-lg font-bold">
            <dt>{m.total}</dt>
            <dd class="text-end tabular-nums">
              {normal(CHARGED)}
              {/* The number on the screen counts up; readers of the page itself always get the real total. */}
              <span class="sr-only">{total}</span>
              <span data-bill-total aria-hidden="true">
                {total}
              </span>
            </dd>
          </div>
        </dl>
      </article>
    </div>
  );
}

export function StartButtons({ m, locale }: { m: SiteMessages; locale: Locale }) {
  return (
    <div class="flex flex-wrap justify-center gap-3">
      <a href="/app/register" class="btn btn-primary min-h-13 px-8 text-lg">
        {m.start}
      </a>
      <a href={sitePath("/catalog", locale)} class="btn btn-ghost min-h-13 px-6 text-lg">
        {m.seeDemo}
      </a>
    </div>
  );
}
