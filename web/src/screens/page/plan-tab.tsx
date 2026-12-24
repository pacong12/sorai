import { useState } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { formatRupiah, m, messageText, site } from "@/lib/i18n"
import { useApi } from "@/lib/use-api"
import { Hint, Row, Rows, Section, TabState, usePage } from "./page-kit"

const planSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  priceIdr: z.number(),
  maxRecipients: z.number().nullable(),
  maxPhotos: z.number(),
  hasMusic: z.boolean(),
  hasWatermark: z.boolean(),
  hasCheckin: z.boolean(),
})
const plansSchema = z.object({
  current: planSchema.nullable(),
  plans: z.array(planSchema),
  orders: z.array(z.object({ publicId: z.string(), planCode: z.string(), planName: z.string(), totalIdr: z.number(), status: z.enum(["pending", "paid", "expired", "failed", "refunded"]), checkoutUrl: z.string() })),
  paymentsEnabled: z.boolean(),
})
type Plan = z.infer<typeof planSchema>
type Order = z.infer<typeof plansSchema>["orders"][number]

const ORDER_VARIANTS = { pending: "outline", paid: "default", expired: "secondary", failed: "destructive", refunded: "secondary" } as const

function features(plan: Plan): string[] {
  return [
    plan.maxRecipients === null ? site.recipientsUnlimited : site.recipientsUpTo(plan.maxRecipients),
    plan.maxPhotos === 0 ? site.noPhotos : site.photos(plan.maxPhotos),
    plan.hasMusic ? site.music : site.noMusic,
    plan.hasWatermark ? site.watermark : site.noWatermark,
    ...(plan.hasCheckin ? [site.checkin] : []),
  ]
}

function FeatureList({ plan }: { plan: Plan }) {
  return (
    <ul className="list-disc space-y-1 ps-4 text-sm text-muted-foreground">
      {features(plan).map((feature) => (
        <li key={feature}>{feature}</li>
      ))}
    </ul>
  )
}

type PlanCardProps = { plan: Plan; isCurrent: boolean; canPay: boolean; busy: boolean; onPay: () => void }

function PlanCard({ plan, isCurrent, canPay, busy, onPay }: PlanCardProps) {
  return (
    <li className="flex flex-col gap-4 rounded-lg border p-4">
      <div>
        <h3 className="font-medium">{site.planNames[plan.code] ?? plan.name}</h3>
        <p className="text-xl font-semibold tabular-nums">{formatRupiah(plan.priceIdr)}</p>
        <p className="text-sm text-muted-foreground">{site.oneTime}</p>
      </div>
      <FeatureList plan={plan} />
      <div className="mt-auto">
        {isCurrent ? (
          <Badge>{m.activePlan}</Badge>
        ) : (
          canPay && (
            <Button disabled={busy} onClick={onPay}>
              {m.payQris}
            </Button>
          )
        )}
      </div>
    </li>
  )
}

function OrderRow({ order }: { order: Order }) {
  return (
    <Row
      title={`${site.planNames[order.planCode] ?? order.planName} · ${formatRupiah(order.totalIdr)}`}
      detail={order.publicId}
      badges={<Badge variant={ORDER_VARIANTS[order.status]}>{m.orderStatus[order.status]}</Badge>}
      actions={
        order.status === "pending" && (
          <Button size="sm" render={<a href={order.checkoutUrl} />}>
            {m.continuePayment}
          </Button>
        )
      }
    />
  )
}

export function PlanTab() {
  const { base } = usePage()
  const { data, error, reload } = useApi(`${base}/plan`, plansSchema)
  const [busy, setBusy] = useState(false)
  if (!data) return <TabState error={error} onRetry={reload} />
  const pay = async (planId: number) => {
    setBusy(true)
    const result = await api(`${base}/checkout`, z.object({ checkoutUrl: z.url() }), { method: "POST", body: { planId } })
    if (result.ok) return window.location.assign(result.data.checkoutUrl)
    setBusy(false)
    toast.error(messageText(result.code))
  }
  const { current, plans, orders, paymentsEnabled } = data
  return (
    <>
      {current && (
        <Section title={m.currentPlan} description={site.planNames[current.code] ?? current.name}>
          <FeatureList plan={current} />
        </Section>
      )}
      <Section title={m.choosePlan} description={paymentsEnabled ? undefined : m.paymentsOff}>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-4">
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} isCurrent={plan.id === current?.id} canPay={paymentsEnabled} busy={busy} onPay={() => void pay(plan.id)} />
          ))}
        </ul>
      </Section>
      <Section title={m.orders}>
        {orders.length === 0 ? (
          <Hint>{m.noOrders}</Hint>
        ) : (
          <Rows>
            {orders.map((order) => (
              <OrderRow key={order.publicId} order={order} />
            ))}
          </Rows>
        )}
      </Section>
    </>
  )
}
