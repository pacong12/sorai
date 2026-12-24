import type { Locale } from "../../i18n/locales";
import type { SiteMessages } from "../../i18n/site-messages";
import type { PlanRow } from "../../modules/payments/payments.repository";

type Copy = { plans: PlanRow[]; m: SiteMessages; locale: Locale };

function features(plan: PlanRow, m: SiteMessages): string[] {
  return [
    plan.maxRecipients === null ? m.recipientsUnlimited : m.recipientsUpTo(plan.maxRecipients),
    plan.maxPhotos === 0 ? m.noPhotos : m.photos(plan.maxPhotos),
    plan.hasMusic ? m.music : m.noMusic,
    plan.hasWatermark ? m.watermark : m.noWatermark,
    ...(plan.hasCheckin ? [m.checkin] : []),
    m.forever,
  ];
}

const price = (amount: number, locale: Locale) =>
  new Intl.NumberFormat(locale, { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);

/** Prices come from the plans table, so the page never disagrees with checkout; admin-renamed plans keep their name in Indonesian. */
export function PricingTable({ plans, m, locale }: Copy) {
  const kind = { any: m.kindAny, invitation: m.kindInvitation, card: m.kindCard } as const;
  return (
    <div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-4">
      {plans.map((plan) => (
        <article class={`flex min-w-0 flex-col gap-3 rounded-box p-6 ${plan.hasCheckin ? "bg-neutral text-neutral-content" : "border border-base-300 bg-base-100"}`}>
          <p class="text-sm opacity-70">{kind[plan.kind]}</p>
          <h3 class="font-display text-xl font-semibold">{m.planNames[plan.code] ?? plan.name}</h3>
          <p class="font-display text-3xl font-bold tabular-nums">{price(plan.priceIdr, locale)}</p>
          {plan.priceIdr > 0 && <p class="text-sm opacity-70">{m.oneTime}</p>}
          <ul class="mt-2 flex flex-col gap-1.5 text-sm">
            {features(plan, m).map((feature) => (
              <li>{feature}</li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

export function StartButtons({ m, tone = "light" }: { m: SiteMessages; tone?: "light" | "dark" }) {
  return (
    <div class="flex flex-wrap gap-3">
      <a href="/app/register" class="btn btn-primary min-h-12 px-6 text-base">
        {m.start}
      </a>
      <a href="/app/login" class={`btn min-h-12 px-6 text-base ${tone === "dark" ? "btn-ghost text-neutral-content" : "btn-outline"}`}>
        {m.navLogin}
      </a>
    </div>
  );
}
