import { Link } from "react-router"
import { z } from "zod"
import { ListCard, type Column } from "@/components/data-list"
import { OrderAction, orderSchema, OrderStatus } from "@/components/orders"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { TableCell, TableRow } from "@/components/ui/table"
import { formatDay, formatPrice, m } from "@/lib/i18n"
import { useApi } from "@/lib/use-api"
import { useList } from "@/lib/use-list"

const paymentSchema = orderSchema.extend({ /** null once the page is deleted. */ pageId: z.number().nullable(), pageTitle: z.string().nullable() })
const paymentsSchema = z.object({ orders: z.array(paymentSchema) })
type Payment = z.infer<typeof paymentSchema>

const COLUMNS: Column[] = [
  { label: m.title, by: "title" },
  { label: m.date, by: "date", className: "hidden sm:table-cell" },
  { label: m.status, by: "status" },
  { label: m.actions, className: "text-end" },
]
const nameOf = (payment: Payment) => payment.pageTitle ?? payment.publicId
const SORTS = {
  title: nameOf,
  date: (payment: Payment) => payment.date,
  status: (payment: Payment) => m.orderStatus[payment.status],
}

/** What was paid, or still is to be paid, over all pages. */
export function PaymentsScreen() {
  const { data, error, reload } = useApi("/payments", paymentsSchema)
  const list = useList(data?.orders ?? [], {
    match: (payment, query) => `${nameOf(payment)} ${payment.receipt ?? ""} ${payment.publicId}`.toLowerCase().includes(query),
    filter: (payment, status) => payment.status === status,
    sorts: SORTS,
  })
  return (
    <ListCard
      title={m.paymentsTitle}
      description={m.paymentsIntro}
      list={list}
      searchLabel={m.searchPayments}
      filter={{ label: m.status, options: Object.entries(m.orderStatus) }}
      columns={COLUMNS}
      data={data}
      error={error}
      onRetry={reload}
      empty={
        <Empty>
          <EmptyHeader>
            <EmptyTitle>{m.noPayments}</EmptyTitle>
            <EmptyDescription>{m.signupIntro}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      }
      row={(payment) => (
        <TableRow key={payment.publicId}>
          <TableCell className="max-w-64 whitespace-normal [overflow-wrap:anywhere]">
            {payment.pageId === null ? <span className="block font-medium">{nameOf(payment)}</span> : <Link to={`/pages/${payment.pageId}/bill`} className="block font-medium underline-offset-4 hover:underline">{nameOf(payment)}</Link>}
            <span className="block tabular-nums">{formatPrice(payment.totalAmount, payment.currency)}</span>
            <span className="block text-muted-foreground"><bdi dir="ltr">{payment.receipt ?? payment.publicId}</bdi></span>
            <span className="block text-muted-foreground sm:hidden">{formatDay(payment.date)}</span>
          </TableCell>
          <TableCell className="hidden sm:table-cell">{formatDay(payment.date)}</TableCell>
          <TableCell>
            <OrderStatus order={payment} />
          </TableCell>
          <TableCell className="text-end"><OrderAction order={payment} base={payment.pageId === null ? null : `/pages/${payment.pageId}`} /></TableCell>
        </TableRow>
      )}
    />
  )
}
