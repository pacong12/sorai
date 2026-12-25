import { useEffect, useId, useState } from "react"
import { Link } from "react-router"
import { toast } from "sonner"
import { z } from "zod"
import { type Extra, EXTRAS, INCLUDED_RECIPIENTS } from "@domain/billing"
import { CURRENCIES, type Currency } from "@domain/regions"
import { BillLines, billLineSchema, currencySchema } from "@/components/bill-lines"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { api } from "@/lib/api"
import { formatDay, formatPrice, m, messageText, site, switchCurrency } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { MissingParts } from "./missing-parts"
import { Hint, Row, Rows, Section, TabState, usePage } from "./page-kit"

const orderSchema = z.object({
  publicId: z.string(),
  items: z.array(billLineSchema),
  totalAmount: z.number(),
  currency: currencySchema,
  status: z.enum(["pending", "paid", "expired", "failed", "refunded"]),
  checkoutUrl: z.string(),
  receipt: z.string().nullable(),
  date: z.string(),
})
const billSchema = z.object({ lines: z.array(billLineSchema), totalAmount: z.number(), currency: currencySchema, orders: z.array(orderSchema), paymentsEnabled: z.boolean(), canChooseCurrency: z.boolean() })
type Bill = z.infer<typeof billSchema>
type Order = Bill["orders"][number]

const ORDER_VARIANTS = { pending: "outline", paid: "default", expired: "secondary", failed: "destructive", refunded: "secondary" } as const

const POLL_MS = 5_000
/** Long enough for a payment made just now; an invoice left open does not keep the page asking for an hour. */
const POLLS = 60

/** While a payment is on its way, asks again until it has arrived. */
function useWaitForPayment(isWaiting: boolean, refresh: () => Promise<void>) {
  useEffect(() => {
    if (!isWaiting) return
    let polls = 0
    const timer = setInterval(() => {
      if (document.hidden) return
      polls += 1
      if (polls >= POLLS) clearInterval(timer)
      void refresh()
    }, POLL_MS)
    return () => clearInterval(timer)
  }, [isWaiting, refresh])
}

function PayButton({ totalAmount, currency }: Pick<Bill, "totalAmount" | "currency">) {
  const { data, reload, base } = usePage()
  const [busy, setBusy] = useState(false)
  const isDraft = data.page.status === "draft"
  const pay = async () => {
    setBusy(true)
    const result = await api(`${base}/checkout`, z.object({ checkoutUrl: z.url() }), { method: "POST", body: { totalAmount, currency } })
    if (result.ok) return window.location.assign(result.data.checkoutUrl)
    setBusy(false)
    toast.error(messageText(result.code))
    await reload()
  }
  return (
    <Button size="lg" disabled={busy} onClick={() => void pay()} className="self-start">
      {busy && <Spinner data-icon="inline-start" />}
      {isDraft ? m.payAndPublish : currency === "IDR" ? m.pay : site.payTitle}
    </Button>
  )
}

/** The country is a guess. Rupiah is paid with QRIS, dollars by card. */
function CurrencyChoice({ current }: { current: Currency }) {
  return (
    <div role="group" aria-label={site.currency} className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      {site.currency}
      {CURRENCIES.map((currency) => (
        <Button key={currency} size="sm" variant={currency === current ? "secondary" : "ghost"} aria-pressed={currency === current} onClick={() => currency !== current && switchCurrency(currency)}>
          {currency}
        </Button>
      ))}
    </div>
  )
}

/** What the page still has to pay. The items come with the page itself, so they follow every change. */
export function BillSection() {
  const { data, reload, base } = usePage()
  const { data: bill, error, reload: reloadBill } = useApi(`${base}/bill`, billSchema)
  const isWaiting = bill?.orders.some(({ status }) => status === "pending") ?? false
  useWaitForPayment(isWaiting, reloadBill)
  const paidOrders = bill?.orders.filter(({ status }) => status === "paid").length
  // A payment that just arrived may also have published the page.
  useEffect(() => {
    if (paidOrders) void reload()
  }, [paidOrders, reload])
  const { lines, totalAmount, currency } = data.bill
  if (!bill) return <TabState error={error} onRetry={reloadBill} />
  return (
    <>
      <Section title={m.billTitle} description={totalAmount > 0 ? m.billIntro : m.billPaid}>
        {totalAmount > 0 && (
          <>
            {data.page.status === "published" && <Hint>{m.billAdded}</Hint>}
            <BillLines lines={lines} totalAmount={totalAmount} currency={currency} />
            {bill.canChooseCurrency && <CurrencyChoice current={currency} />}
            {data.page.status === "draft" && data.blockers.length > 0 ? <MissingParts /> : bill.paymentsEnabled ? <PayButton totalAmount={totalAmount} currency={currency} /> : <Hint>{m.paymentsOff}</Hint>}
          </>
        )}
        {isWaiting && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner />
            {m.waitingPayment}
          </p>
        )}
      </Section>
      {bill.orders.length > 0 && <Payments orders={bill.orders} base={base} />}
    </>
  )
}

function Payments({ orders, base }: { orders: readonly Order[]; base: string }) {
  return (
    <Section title={m.payments}>
      <Rows>
        {orders.map((order) => (
          <Row
            key={order.publicId}
            title={formatPrice(order.totalAmount, order.currency)}
            detail={`${formatDay(order.date)} · ${order.receipt ?? order.publicId}`}
            badges={<Badge variant={ORDER_VARIANTS[order.status]}>{m.orderStatus[order.status]}</Badge>}
            actions={
              order.status === "pending" ? (
                <Button size="sm" render={<a href={order.checkoutUrl} />}>
                  {m.continuePayment}
                </Button>
              ) : (
                order.receipt && (
                  <Button size="sm" variant="outline" render={<Link to={`${base}/receipts/${order.publicId}`} />}>
                    {m.receipt}
                  </Button>
                )
              )
            }
          />
        ))}
      </Rows>
    </Section>
  )
}

function ExtraRow({ extra }: { extra: Extra }) {
  const id = useId()
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  const { extras } = data.page
  const change = (on: boolean) => void send(`${base}/extras`, { method: "PUT", body: { extras: on ? [...extras, extra] : extras.filter((name) => name !== extra) } })
  return (
    <Item role="listitem" size="sm" className="flex-nowrap px-0">
      <ItemContent className="min-w-0">
        <ItemTitle>
          <Label htmlFor={id}>{site.billItems[extra]}</Label>
        </ItemTitle>
        <ItemDescription className="line-clamp-none text-start">
          {formatPrice(data.prices[extra], data.prices.currency)}
          {extra === "recipients" && `. ${m.recipientsHint(INCLUDED_RECIPIENTS)}`}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <Switch id={id} checked={extras.includes(extra)} disabled={busy} onCheckedChange={change} />
      </ItemActions>
    </Item>
  )
}

/** What cannot be read from the page's content, so the owner switches it on. */
export function ExtrasSection() {
  const { kind } = usePage().data.page
  return (
    <Section title={site.extrasTitle} description={m.extrasIntro}>
      <ItemGroup className="gap-0 divide-y">
        {EXTRAS.filter((extra) => kind === "invitation" || extra !== "checkin").map((extra) => (
          <ExtraRow key={extra} extra={extra} />
        ))}
      </ItemGroup>
    </Section>
  )
}

/** The running total, in view while the page is being filled in. */
export function Estimate({ className }: { className?: string }) {
  const { totalAmount, currency } = usePage().data.bill
  if (totalAmount === 0) return null
  return (
    <p className={className} aria-live="polite">
      <span className="block text-xs text-muted-foreground">{m.estimate}</span>
      <span className="block font-semibold tabular-nums">{formatPrice(totalAmount, currency)}</span>
    </p>
  )
}

/** What something will cost and what that means for guests, with the way to pay. */
export function BillNotice({ base, totalAmount, currency, text }: { base: string; totalAmount: number; currency: Currency; text?: string | undefined }) {
  return (
    <Alert>
      <AlertTitle className="flex flex-wrap items-center justify-between gap-2">
        <span>
          {text ? m.billTitle : m.estimate}: <span className="tabular-nums">{formatPrice(totalAmount, currency)}</span>
          {text && <span className="block font-normal text-muted-foreground">{text}</span>}
        </span>
        <Button size="sm" variant="outline" render={<Link to={`${base}/bill`} />}>
          {m.seeBill}
        </Button>
      </AlertTitle>
    </Alert>
  )
}

export function BillTab() {
  return (
    <>
      <BillSection />
      <ExtrasSection />
    </>
  )
}
