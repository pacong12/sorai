import type { Locale } from "../../i18n/locales";
import type { SiteMessages } from "../../i18n/site-messages";
import type { PlanRow } from "../../modules/payments/payments.repository";

type Copy = { plans: PlanRow[]; m: SiteMessages; locale: Locale };

type Feature = readonly [included: boolean, label: string];

function features(plan: PlanRow, m: SiteMessages): Feature[] {
  return [
    [true, plan.maxRecipients === null ? m.recipientsUnlimited : m.recipientsUpTo(plan.maxRecipients)],
    [plan.maxPhotos > 0, plan.maxPhotos === 0 ? m.noPhotos : m.photos(plan.maxPhotos)],
    [plan.hasMusic, plan.hasMusic ? m.music : m.noMusic],
    [!plan.hasWatermark, plan.hasWatermark ? m.watermark : m.noWatermark],
    ...(plan.hasCheckin ? [[true, m.checkin] as const] : []),
    [true, m.forever],
  ];
}

const price = (amount: number, locale: Locale) =>
  new Intl.NumberFormat(locale, { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);

function Mark({ included }: { included: boolean }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" class="mt-0.5 size-4 shrink-0 fill-none stroke-current" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d={included ? "M4 11L8 15L16 5" : "M5 10H15"} />
    </svg>
  );
}

/** Prices come from the plans table, so the page never disagrees with checkout; admin-renamed plans keep their name in Indonesian. */
export function PricingTable({ plans, m, locale }: Copy) {
  const kind = { any: m.kindAny, invitation: m.kindInvitation, card: m.kindCard } as const;
  return (
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {plans.map((plan) => (
        <article class={`flex min-w-0 flex-col gap-5 rounded-2xl p-6 ${plan.hasCheckin ? "bg-primary text-primary-content" : "bg-base-100 ring-1 ring-base-300"}`}>
          <div class="flex flex-col gap-1">
            <h3 class="font-display text-xl font-bold">{m.planNames[plan.code] ?? plan.name}</h3>
            <p class="text-sm">{kind[plan.kind]}</p>
          </div>
          <div class="flex min-h-16 flex-col gap-1">
            <p class="font-display text-3xl font-extrabold tabular-nums">{price(plan.priceIdr, locale)}</p>
            {plan.priceIdr > 0 && <p class="text-sm">{m.oneTime}</p>}
          </div>
          <ul class="flex flex-col gap-2 text-sm">
            {features(plan, m).map(([included, feature]) => (
              <li class={`flex gap-2 ${included ? "" : "opacity-75"}`}>
                <Mark included={included} />
                <span class="min-w-0">{feature}</span>
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

export function StartButtons({ m }: { m: SiteMessages }) {
  return (
    <div class="flex flex-wrap justify-center gap-3">
      <a href="/app/register" class="btn btn-primary min-h-13 px-8 text-lg">
        {m.start}
      </a>
      <a href="/app/login" class="btn btn-ghost min-h-13 px-6 text-lg">
        {m.navLogin}
      </a>
    </div>
  );
}
