import { Link } from "react-router"
import { z } from "zod"
import { billLineSchema, currencySchema } from "@/components/bill-lines"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { m } from "@/lib/i18n"

export const orderSchema = z.object({
  publicId: z.string(),
  items: z.array(billLineSchema),
  /** Before the unique code that QRIS adds. */
  amount: z.number(),
  totalAmount: z.number(),
  currency: currencySchema,
  status: z.enum(["pending", "paid", "expired", "failed", "refunded"]),
  checkoutUrl: z.string(),
  qris: z.string().nullable(),
  secondsLeft: z.number(),
  receipt: z.string().nullable(),
  date: z.string(),
})
export type Order = z.infer<typeof orderSchema>

const VARIANTS = { pending: "outline", paid: "default", expired: "secondary", failed: "destructive", refunded: "secondary" } as const

export const OrderStatus = ({ order }: { order: Order }) => <Badge variant={VARIANTS[order.status]}>{m.orderStatus[order.status]}</Badge>

/** Pay an open order, or read the receipt of a paid one. */
/** `base` is null once the page is deleted: nothing left to pay, but the receipt stays. */
export function OrderAction({ order, base }: { order: Order; base: string | null }) {
  if (order.status === "pending" && base !== null) {
    return (
      <Button size="sm" render={order.qris ? <Link to={`${base}/checkout`} /> : <a href={order.checkoutUrl} />}>
        {m.continuePayment}
      </Button>
    )
  }
  return (
    order.receipt && (
      <Button size="sm" variant="outline" render={<Link to={`${base ?? ""}/receipts/${order.publicId}`} />}>
        {m.receipt}
      </Button>
    )
  )
}
