import { Link } from "react-router"
import { z } from "zod"
import { billLineSchema, currencySchema } from "@/components/bill-lines"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { m } from "@/lib/i18n"

export const orderSchema = z.object({
  publicId: z.string(),
  items: z.array(billLineSchema),
  totalAmount: z.number(),
  currency: currencySchema,
  status: z.enum(["pending", "paid", "expired", "failed", "refunded"]),
  checkoutUrl: z.string(),
  receipt: z.string().nullable(),
  date: z.string(),
})
export type Order = z.infer<typeof orderSchema>

const VARIANTS = { pending: "outline", paid: "default", expired: "secondary", failed: "destructive", refunded: "secondary" } as const

export const OrderStatus = ({ order }: { order: Order }) => <Badge variant={VARIANTS[order.status]}>{m.orderStatus[order.status]}</Badge>

/** Pay an open order, or read the receipt of a paid one. */
export function OrderAction({ order, base }: { order: Order; base: string }) {
  if (order.status === "pending") {
    return (
      <Button size="sm" render={<a href={order.checkoutUrl} />}>
        {m.continuePayment}
      </Button>
    )
  }
  return (
    order.receipt && (
      <Button size="sm" variant="outline" render={<Link to={`${base}/receipts/${order.publicId}`} />}>
        {m.receipt}
      </Button>
    )
  )
}
