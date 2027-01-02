import { useEffect, useId } from "react"
import { Link } from "react-router"
import { z } from "zod"
import { type Extra, extrasOf, INCLUDED_PHOTOS, INCLUDED_RECIPIENTS, normalTotal } from "@domain/billing"
import type { Currency } from "@domain/regions"
import { BillLines, billLineSchema, currencySchema } from "@/components/bill-lines"
import { NormalPrice } from "@/components/normal-price"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { extraPrice, formatDay, formatPrice, m, site } from "@/lib/i18n"
import { type Order, OrderAction, orderSchema, OrderStatus } from "@/components/orders"
import { useApi, useChange } from "@/lib/use-api"
import { MissingParts } from "./missing-parts"
import { Hint, Row, Rows, Section, TabState, usePage } from "./page-kit"

export const billSchema = z.object({ lines: z.array(billLineSchema), totalAmount: z.number(), currency: currencySchema, orders: z.array(orderSchema), paymentsEnabled: z.boolean(), currencies: z.array(currencySchema), waysToPay: z.array(z.string()) })

const POLL_MS = 5_000
/** Long enough for a payment made just now; an invoice left open does not keep the page asking for an hour. */
const POLLS = 60

/** While a payment is on its way, asks again until it has arrived. */
export function useWaitForPayment(isWaiting: boolean, refresh: () => Promise<void>, polls = POLLS) {
  useEffect(() => {
    if (!isWaiting) return
    let asked = 0
    const timer = setInterval(() => {
      if (document.hidden) return
      asked += 1
      if (asked >= polls) clearInterval(timer)
      void refresh()
    }, POLL_MS)
    return () => clearInterval(timer)
  }, [isWaiting, refresh, polls])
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
            {data.bundle === "cheaper" && <Hint>{site.bundleAuto}</Hint>}
            {lines.some(({ code }) => code === "photo") && <Hint>{site.photosIncluded(INCLUDED_PHOTOS)}</Hint>}
            {!data.isOwner ? (
              <Hint>{m.ownerPays}</Hint>
            ) : data.page.status === "draft" && data.blockers.length > 0 ? (
              <MissingParts />
            ) : (
              <Button size="lg" className="self-start" render={<Link to={`${base}/checkout`} />}>
                {data.page.status === "draft" ? m.payAndPublish : m.checkoutTitle}
              </Button>
            )}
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
            badges={<OrderStatus order={order} />}
            actions={<OrderAction order={order} base={base} />}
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
  const isBundle = extra === "bundle"
  /** Nothing to switch: it is paid, or the bill took the package by itself. */
  const isFixed = isBundle && (data.bundle === "paid" || data.bundle === "cheaper")
  const isOn = isFixed || extras.includes(extra)
  const change = (on: boolean) => void send(`${base}/extras`, { method: "PUT", body: { extras: on ? [...extras, extra] : extras.filter((name) => name !== extra) } })
  return (
    <Item role="listitem" size="sm" className="flex-nowrap px-0">
      <ItemContent className="min-w-0">
        <ItemTitle>
          <Label htmlFor={id}>{site.billItems[extra]}</Label>
        </ItemTitle>
        <ItemDescription className="line-clamp-none text-start">
          <NormalPrice normal={data.normalPrices[extra]} now={data.prices[extra]} currency={data.prices.currency} />
          {isBundle && data.bundle === "paid" ? m.orderStatus.paid : extraPrice(data.prices[extra], data.prices.currency)}
          {isBundle && `. ${site.bundleIntro}`}
          {extra === "unbranded" && `. ${site.free}: ${site.cardNote}`}
          {extra === "recipients" && `. ${m.recipientsHint(INCLUDED_RECIPIENTS)}`}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <Switch id={id} checked={isOn} disabled={busy || isFixed} onCheckedChange={change} />
      </ItemActions>
    </Item>
  )
}

/** What cannot be read from the page's content, so the owner switches it on. */
export function ExtrasSection() {
  const { page, prices, bundle } = usePage().data
  // Without a price there is no package, and no name on a card to take away. The longer list is part of the package.
  const isOffered = (extra: Extra) => ((extra !== "bundle" && extra !== "unbranded") || prices[extra] > 0) && (extra !== "recipients" || bundle === null)
  return (
    <Section title={site.extrasTitle} description={m.extrasIntro}>
      <ItemGroup className="gap-0 divide-y">
        {extrasOf(page.kind).filter(isOffered).map((extra) => (
          <ExtraRow key={extra} extra={extra} />
        ))}
      </ItemGroup>
    </Section>
  )
}

/** The running total, in view while the page is being filled in. */
export function Estimate({ className }: { className?: string }) {
  const { lines, totalAmount, currency } = usePage().data.bill
  if (totalAmount === 0) return null
  return (
    <p className={className} aria-live="polite">
      <span className="block text-xs text-muted-foreground">{m.estimate}</span>
      <span className="block font-semibold tabular-nums">
        <NormalPrice normal={normalTotal(lines)} now={totalAmount} currency={currency} />
        {formatPrice(totalAmount, currency)}
      </span>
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
