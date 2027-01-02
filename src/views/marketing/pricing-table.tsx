import { type BillItem, BUNDLED, INCLUDED_PHOTOS, INCLUDED_RECIPIENTS, MAX_PHOTOS } from "../../domain/billing";
import { formatMoney } from "../../domain/money";
import type { Locale } from "../../i18n/locales";
import { sitePath } from "../../lib/languages";
import type { SiteMessages } from "../../i18n/site-messages";
import type { Offer } from "../../modules/discounts/discounts.repository";
import { NormalPrice } from "./sale";

type Copy = Offer & { /** Whether pages can have a domain of their own here. */ hasDomains: boolean; m: SiteMessages; locale: Locale };

const EXTRAS: readonly BillItem[] = ["photo", "video", "music", "theme", "theme3d", "recipients", "checkin", "album", "domain", "unbranded"];
type Line = readonly [code: BillItem, quantity: number];
/** Photos are left out of what the package costs apart: how many somebody needs is a guess. */
const APART = BUNDLED.filter((code) => code !== "photo");

/** Prices come from the same table as the bill, so this page never disagrees with checkout. */
export function PricingTable({ hasDomains, prices, sale, m, locale }: Copy) {
  const money = (amount: number) => formatMoney(amount, prices.currency, locale);
  const price = (code: BillItem) => (prices[code] === 0 ? m.free : money(prices[code]));
  /** The normal price of the same things, while there is a sale. */
  const normal = (items: readonly Line[], extra?: string) => {
    const total = items.reduce((sum, [code, quantity]) => sum + (sale?.normal[code] ?? 0) * quantity, 0);
    return total > 0 && <NormalPrice price={money(total)} m={m} {...(extra ? { class: extra } : {})} />;
  };
  const apart = APART.reduce((sum, code) => sum + prices[code], 0);
  return (
    <div data-bill class={`grid gap-4 ${prices.bundle > 0 ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}>
      {prices.bundle > 0 && (
        <article data-bill-bundle class="flex min-w-0 flex-col gap-3 rounded-2xl bg-primary p-6 text-primary-content">
          <h3 class="font-display text-2xl font-bold">{m.billItems.bundle}</h3>
          <p class="font-display text-5xl font-extrabold tabular-nums">
            {normal([["bundle", 1]], "block text-xl")}
            {price("bundle")}
          </p>
          {apart > prices.bundle && <p class="text-sm">{m.bundleApart(money(apart))}</p>}
          <p>{m.bundleIntro}</p>
          <ul class="flex flex-col gap-2 border-t border-current/25 pt-4">
            {BUNDLED.map((code) => (
              <li class="flex items-start gap-2">
                <svg viewBox="0 0 24 24" aria-hidden="true" class="mt-0.5 size-5 shrink-0 fill-none stroke-current stroke-[2.5]"><path d="M5 12.5L10 17.5L19 7" /></svg>
                <span class="min-w-0">{code === "photo" ? m.bundlePhotos(MAX_PHOTOS) : m.billItems[code]}</span>
              </li>
            ))}
          </ul>
          <p class="mt-auto pt-3 text-sm">
            {m.oneTime}. {m.forever}
          </p>
        </article>
      )}
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        {([["invitation", m.kindInvitation, m.photosIncluded(INCLUDED_PHOTOS)], ["card", m.kindCard, prices.card === 0 && prices.unbranded > 0 ? m.cardNote : m.photosIncluded(INCLUDED_PHOTOS)]] as const).map(([code, name, note]) => (
          <article class="flex min-w-0 flex-col gap-2 rounded-2xl bg-base-100 p-6 ring-1 ring-base-300">
            <h3 class="font-display text-xl font-bold">{name}</h3>
            <p class="font-display text-4xl font-extrabold tabular-nums">
              {normal([[code, 1]], "block text-xl")}
              {price(code)}
            </p>
            {prices[code] > 0 && <p class="text-sm">{m.oneTime}</p>}
            <p class="text-sm">{note}</p>
            <p class="mt-auto pt-3 text-sm">
              {m.recipientsIncluded(INCLUDED_RECIPIENTS)} {m.forever}
            </p>
          </article>
        ))}
      </div>
      <article class="flex min-w-0 flex-col gap-4 rounded-2xl bg-base-100 p-6 ring-1 ring-base-300">
        <h3 class="font-display text-xl font-bold">{m.extrasTitle}</h3>
        <dl class="flex flex-col divide-y divide-base-300">
          {EXTRAS.filter((code) => (code !== "domain" || hasDomains) && (code !== "unbranded" || prices.unbranded > 0)).map((code) => (
            <div class="flex items-baseline justify-between gap-4 py-3">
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
