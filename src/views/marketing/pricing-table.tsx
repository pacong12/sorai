import { formatRupiah } from "../../domain/payment-outcome";
import type { PlanRow } from "../../modules/payments/payments.repository";
import { LinkButton } from "../ui";

const KIND_LABEL: Record<PlanRow["kind"], string> = { any: "Undangan dan kartu", invitation: "Undangan", card: "Kartu ucapan" };

function features(plan: PlanRow): string[] {
  return [
    plan.maxRecipients === null ? "Penerima tanpa batas" : `Hingga ${plan.maxRecipients} penerima`,
    plan.maxPhotos === 0 ? "Tanpa foto" : `${plan.maxPhotos} foto`,
    plan.hasMusic ? "Musik latar" : "Tanpa musik",
    plan.hasWatermark ? "Ada watermark Sorai" : "Tanpa watermark",
    ...(plan.hasCheckin ? ["QR check-in tamu"] : []),
    "Halaman bisa dibuka selamanya",
  ];
}

/** Prices come from the plans table, so the page never disagrees with checkout. */
export function PricingTable({ plans }: { plans: PlanRow[] }) {
  return (
    <div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-4">
      {plans.map((plan) => (
        <article class="flex min-w-0 flex-col gap-3 rounded-box border border-base-300 bg-base-100 p-5">
          <p class="text-sm opacity-70">{KIND_LABEL[plan.kind]}</p>
          <h3 class="text-lg font-semibold">{plan.name}</h3>
          <p class="text-2xl font-semibold tabular-nums">{plan.priceIdr === 0 ? "Gratis" : formatRupiah(plan.priceIdr)}</p>
          {plan.priceIdr > 0 && <p class="text-sm opacity-70">Sekali bayar per halaman</p>}
          <ul class="flex flex-col gap-1 text-sm">
            {features(plan).map((feature) => (
              <li>{feature}</li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

export function StartButtons() {
  return (
    <div class="flex flex-wrap justify-center gap-3">
      <LinkButton href="/app/register">Mulai gratis</LinkButton>
      <LinkButton href="/app/login" variant="secondary">
        Masuk
      </LinkButton>
    </div>
  );
}
