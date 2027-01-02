import { ArrowLeftIcon, CircleCheckIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import { toast } from "sonner"
import { z } from "zod"
import { sameLines } from "@domain/billing"
import type { Currency } from "@domain/regions"
import { BillLines } from "@/components/bill-lines"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { ThemePicture } from "@/components/theme-picture"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Spinner } from "@/components/ui/spinner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { api } from "@/lib/api"
import { brandName } from "@/lib/brand"
import { formatPrice, m, messageText, occasionName, site, switchCurrency } from "@/lib/i18n"
import { useApi } from "@/lib/use-api"
import { billSchema, useWaitForPayment } from "./bill-tab"
import { DiscountSection } from "./discount-section"
import { QrisPanel } from "./qris-panel"
import { MissingParts } from "./missing-parts"
import { Hint, PageContextProvider, pageDataSchema, usePage } from "./page-kit"
import { PageMissing } from "./page-layout"

/** Opens the QRIS code on this screen, or takes the buyer to the page of the gateway. */
function PayButton({ totalAmount, currency, onCode }: { totalAmount: number; currency: Currency; onCode: () => Promise<void> }) {
  const { reload, base } = usePage()
  const [busy, setBusy] = useState(false)
  const pay = async () => {
    setBusy(true)
    const result = await api(`${base}/checkout`, z.object({ checkoutUrl: z.url(), hasQris: z.boolean() }), { method: "POST", body: { totalAmount, currency } })
    if (result.ok && !result.data.hasQris) return window.location.assign(result.data.checkoutUrl)
    if (result.ok) await onCode()
    setBusy(false)
    if (result.ok) return
    toast.error(messageText(result.code))
    await reload()
  }
  return (
    <Button size="lg" disabled={busy} onClick={() => void pay()} className="h-11 w-full text-base">
      {busy && <Spinner data-icon="inline-start" />}
      {m.payAmount(formatPrice(totalAmount, currency))}
    </Button>
  )
}

/** The country is a guess. Rupiah is paid with QRIS, other money through Polar. */
function CurrencyChoice({ current, currencies }: { current: Currency; currencies: readonly Currency[] }) {
  if (currencies.length < 2) return null
  const choose = (next: Currency | undefined) => next && next !== current && switchCurrency(next)
  return (
    <div className="flex items-center justify-between gap-2 text-sm">
      <span className="text-muted-foreground">{site.currency}</span>
      <ToggleGroup variant="outline" size="sm" aria-label={site.currency} value={[current]} onValueChange={(value) => choose(value[0] as Currency | undefined)}>
        {currencies.map((currency) => (
          <ToggleGroupItem key={currency} value={currency}>
            {currency}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

/** What is being paid for. */
function PageItem() {
  const { page, templates } = usePage().data
  const theme = templates.find(({ id }) => id === page.templateId)?.theme
  return (
    <Item className="flex-nowrap p-0">
      {theme && (
        <ItemMedia>
          <ThemePicture theme={theme} occasion={page.occasion} tint={page.tint} className="h-20 w-16" />
        </ItemMedia>
      )}
      <ItemContent className="min-w-0">
        <ItemTitle className="line-clamp-none w-auto [overflow-wrap:anywhere]">{page.title || page.slug}</ItemTitle>
        <ItemDescription className="text-start [overflow-wrap:anywhere]">
          {occasionName(page.occasion)}, <bdi dir="ltr">/u/{page.slug}</bdi>
        </ItemDescription>
      </ItemContent>
    </Item>
  )
}

/** Shown once nothing is left to pay: straight after paying, or when the address is opened later. */
function Settled({ receiptId }: { receiptId: string | undefined }) {
  const { data, base } = usePage()
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CircleCheckIcon />
        </EmptyMedia>
        <EmptyTitle role="status">{receiptId ? m.paymentReceived : m.billPaid}</EmptyTitle>
        {data.page.status === "published" && <EmptyDescription>{m.shareTitle}</EmptyDescription>}
      </EmptyHeader>
      <EmptyContent>
        <Button size="lg" render={<Link to={base} />}>
          {m.manage}
        </Button>
        {receiptId && (
          <Button variant="outline" render={<Link to={`${base}/receipts/${receiptId}`} />}>
            {m.receipt}
          </Button>
        )}
        {receiptId && (
          <Button variant="link" render={<Link to="/account" />}>
            {m.contactOffer}
          </Button>
        )}
      </EmptyContent>
    </Empty>
  )
}

function Checkout() {
  const { data, reload, base } = usePage()
  const { data: bill, error, reload: reloadBill } = useApi(`${base}/bill`, billSchema)
  const isWaiting = bill?.orders.some(({ status }) => status === "pending") ?? false
  const { lines, totalAmount, currency } = data.bill
  const sameBill = bill?.orders.filter((order) => order.currency === currency && sameLines(order.items, lines)) ?? []
  const open = sameBill.find(({ qris }) => qris !== null)
  useWaitForPayment(isWaiting, reloadBill, open ? Number.POSITIVE_INFINITY : undefined)
  const paidOrders = bill?.orders.filter(({ status }) => status === "paid") ?? []
  const paidCount = paidOrders.length
  // The payment that just arrived changes the bill, and may have published the page.
  useEffect(() => {
    if (paidCount) void reload()
  }, [paidCount, reload])
  if (!bill) return error ? <LoadError error={error} onRetry={reloadBill} /> : <CardsSkeleton count={1} />
  if (totalAmount === 0) return <Settled receiptId={paidOrders[0]?.publicId} />
  if (open?.qris) {
    return (
      <Card>
        <CardContent className="flex flex-col gap-6">
          <QrisPanel order={open} code={open.qris} refresh={reloadBill} />
          <PageItem />
          <BillLines lines={lines} extra={[[m.uniqueCode, open.totalAmount - open.amount]]} totalAmount={open.totalAmount} currency={currency} />
          <DiscountSection onChange={reloadBill} />
          <CurrencyChoice current={currency} currencies={bill.currencies} />
        </CardContent>
      </Card>
    )
  }
  const isIncomplete = data.page.status === "draft" && data.blockers.length > 0
  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <PageItem />
        <BillLines lines={lines} totalAmount={totalAmount} currency={currency} />
        <DiscountSection onChange={reloadBill} />
        <CurrencyChoice current={currency} currencies={bill.currencies} />
      </CardContent>
      <CardFooter className="flex-col items-stretch gap-3">
        {sameBill[0]?.status === "expired" && currency === "IDR" && <p role="status" className="text-sm">{m.qrisExpired}</p>}
        {isIncomplete ? <MissingParts /> : bill.paymentsEnabled ? <PayButton totalAmount={totalAmount} currency={currency} onCode={reloadBill} /> : <Hint>{m.paymentsOff}</Hint>}
        {isWaiting && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner />
            {m.waitingPayment}
          </p>
        )}
        {bill.paymentsEnabled && <Hint>{currency === "IDR" ? m.qrisHint : m.polarHint}</Hint>}
        {bill.paymentsEnabled && currency !== "IDR" && <p className="text-sm font-medium">{bill.waysToPay.join(" · ")}</p>}
        <p className="flex flex-wrap gap-x-4 text-sm text-muted-foreground">
          <a href="/refund" target="_blank" rel="noopener" className="underline underline-offset-4">{site.legal.refund}</a>
          <a href="/terms" target="_blank" rel="noopener" className="underline underline-offset-4">{site.legal.terms}</a>
        </p>
      </CardFooter>
    </Card>
  )
}

function LoadedCheckout({ base }: { base: string }) {
  const { data, error, reload } = useApi(base, pageDataSchema)
  if (error === "not_found") return <PageMissing />
  if (!data) return error ? <LoadError error={error} onRetry={reload} /> : <CardsSkeleton count={1} />
  if (!data.isOwner) return <Hint>{m.ownerPays}</Hint>
  return (
    <PageContextProvider value={{ data, reload, base }}>
      <Checkout />
    </PageContextProvider>
  )
}

/** Paying on a screen of its own: what, how much, one button. No menu to wander off into. */
export function CheckoutScreen() {
  const { id = "" } = useParams()
  const base = `/pages/${id}`
  if (!/^\d+$/.test(id)) return <PageMissing />
  return (
    <div className="flex min-h-svh flex-col bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 w-full max-w-lg items-center justify-between gap-2 px-4">
          <Button variant="ghost" size="sm" className="-ms-2.5" render={<Link to={`${base}/bill`} />}>
            <ArrowLeftIcon className="rtl:rotate-180" />
            {m.back}
          </Button>
          <p className="flex items-center gap-2 font-semibold">
            <img src="/brand/logo.svg" alt="" className="size-6" />
            {brandName}
          </p>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 px-4 py-6 sm:py-10">
        <h1 className="font-heading text-xl font-semibold">{m.checkoutTitle}</h1>
        <LoadedCheckout key={id} base={base} />
      </main>
    </div>
  )
}
