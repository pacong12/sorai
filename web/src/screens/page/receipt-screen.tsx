import { PrinterIcon } from "lucide-react"
import { Link, useParams } from "react-router"
import { z } from "zod"
import { BillLines, billLineSchema, currencySchema } from "@/components/bill-lines"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { Button } from "@/components/ui/button"
import { brandName } from "@/lib/brand"
import { formatDay, m, occasionName } from "@/lib/i18n"
import { useApi } from "@/lib/use-api"

const receiptSchema = z.object({
  seller: z.object({ name: z.string(), address: z.string(), email: z.string() }),
  number: z.string(),
  paidAt: z.string(),
  buyerName: z.string().nullable(),
  buyerEmail: z.string().nullable(),
  /** null once the page is deleted. */
  pageTitle: z.string().nullable(),
  pageSlug: z.string().nullable(),
  occasion: z.string().nullable(),
  items: z.array(billLineSchema),
  /** Set for orders that bought a plan, from before pages were billed by item. */
  planName: z.string().nullable(),
  amount: z.number(),
  totalAmount: z.number(),
  currency: currencySchema,
  provider: z.enum(["nyecan", "polar"]),
})
type Receipt = z.infer<typeof receiptSchema>

function ReceiptPaper({ receipt }: { receipt: Receipt }) {
  const { seller, number, paidAt, buyerName, buyerEmail, pageTitle, pageSlug, occasion, items, planName, amount, totalAmount, currency, provider } = receipt
  const facts = [
    [m.receiptFor, [buyerName, buyerEmail].filter(Boolean).join(" · ") || "-"],
    [m.receiptDate, `${formatDay(paidAt)} · ${provider === "nyecan" ? "QRIS" : "Polar"}`],
    ...(occasion ? [[occasionName(occasion), `${pageTitle} · /u/${pageSlug}`] as const] : []),
  ] as const
  // Nyecan adds a few rupiah so that each transfer can be told apart.
  const uniqueCode = totalAmount - amount
  const extra = [...(planName ? [[m.olderPlan(planName), amount] as const] : []), ...(uniqueCode === 0 ? [] : [[m.uniqueCode, uniqueCode] as const])]
  return (
    <article className="flex flex-col gap-6 rounded-xl border bg-card p-6 text-card-foreground sm:p-10 print:border-0 print:bg-transparent print:p-0 print:text-black">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-2 font-heading text-2xl font-bold">
            <img src="/brand/logo.svg" alt="" className="size-9" />
            {brandName}
          </p>
          <address dir="ltr" className="text-start text-sm text-muted-foreground not-italic">
            <span className="block">{seller.name}</span>
            <span className="block">{seller.address}</span>
            <span className="block">{seller.email}</span>
          </address>
        </div>
        <div className="sm:text-end">
          <h1 className="text-lg font-semibold">{m.receipt}</h1>
          <p className="tabular-nums"><bdi dir="ltr">{number}</bdi></p>
          <p className="text-sm font-medium">{m.orderStatus.paid}</p>
        </div>
      </header>
      <dl className="grid gap-3 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-8">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 [overflow-wrap:anywhere] max-sm:-mt-3">{value}</dd>
          </div>
        ))}
      </dl>
      <BillLines lines={items} extra={extra} totalAmount={totalAmount} currency={currency} />
    </article>
  )
}

/** A receipt on a page of its own, so the browser prints it, or saves it as a PDF, without the dashboard around it. */
export function ReceiptScreen() {
  const { id = "", publicId = "" } = useParams()
  // Without a page in the address this is the buyer's own copy, which outlives the page.
  const [path, back] = id ? [`/pages/${id}/receipts/${encodeURIComponent(publicId)}`, `/pages/${id}/bill`] : [`/payments/${encodeURIComponent(publicId)}/receipt`, "/payments"]
  const { data, error, reload } = useApi(path, receiptSchema)
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4 sm:py-10 print:max-w-none print:p-0">
      <div className="flex flex-wrap justify-between gap-2 print:hidden">
        <Button variant="outline" render={<Link to={back} />}>
          {m.back}
        </Button>
        {data && (
          <Button onClick={() => window.print()}>
            <PrinterIcon />
            {m.printReceipt}
          </Button>
        )}
      </div>
      {data ? <ReceiptPaper receipt={data} /> : error ? <LoadError error={error} onRetry={reload} /> : <CardsSkeleton />}
    </main>
  )
}
