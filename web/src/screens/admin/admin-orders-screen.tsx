import { DownloadIcon, RefreshCwIcon } from "lucide-react"
import { toast } from "sonner"
import { z } from "zod"
import { billLineSchema, currencySchema } from "@/components/bill-lines"
import { ListCard, RowMenu, type Column } from "@/components/data-list"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { TableCell, TableRow } from "@/components/ui/table"
import { api } from "@/lib/api"
import { messageText } from "@/lib/messages"
import { useApi } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { BILL_ITEM_LABEL, EmptyList, NEWEST_ONLY, StaffOnly, formatDate, formatPrice, useIsSuperAdmin } from "./admin-kit"

const orderSchema = z.object({
  publicId: z.string(),
  status: z.enum(["pending", "paid", "expired", "failed", "refunded"]),
  totalAmount: z.number(),
  currency: currencySchema,
  provider: z.enum(["nyecan", "polar"]),
  items: z.array(billLineSchema),
  planName: z.string(),
  pageSlug: z.string().nullable(),
  createdAt: z.string(),
})
const listSchema = z.object({ orders: z.array(orderSchema) })
const reconcileSchema = z.object({ providerStatus: z.string(), outcome: z.string() })
type Order = z.infer<typeof orderSchema>

const STATUS: Record<Order["status"], { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  pending: { label: "Menunggu", variant: "outline" },
  paid: { label: "Lunas", variant: "default" },
  expired: { label: "Kedaluwarsa", variant: "secondary" },
  failed: { label: "Gagal", variant: "destructive" },
  refunded: { label: "Dikembalikan", variant: "secondary" },
}

/** Orders from before T-033 bought a plan. */
const itemsText = ({ items, planName }: Order) =>
  items.length === 0 ? `Paket ${planName}` : items.map(({ code, quantity }) => (quantity > 1 ? `${BILL_ITEM_LABEL[code]} ${quantity}` : BILL_ITEM_LABEL[code])).join(", ")

const COLUMNS: Column[] = [
  { label: "Pesanan" },
  { label: "Isi", by: "items", className: "hidden md:table-cell" },
  { label: "Total", by: "total" },
  { label: "Status", by: "status" },
  { label: "Dibuat", by: "created", className: "hidden sm:table-cell" },
  { label: "Aksi", className: "text-end" },
]
const SORTS = {
  items: itemsText,
  total: (order: Order) => order.totalAmount,
  status: (order: Order) => STATUS[order.status].label,
  created: (order: Order) => order.createdAt,
}

/** A receipt carries the code of its order behind another prefix. */
const RECEIPT_PREFIX = /^inv-/

function OrdersTable() {
  const isSuperAdmin = useIsSuperAdmin()
  const { data, error, reload } = useApi("/admin/orders", listSchema)
  const list = useList(data?.orders ?? [], {
    match: (order, query) => `${order.publicId} ${order.pageSlug ?? ""} ${itemsText(order)}`.toLowerCase().includes(query.replace(RECEIPT_PREFIX, "")),
    filter: (order, status) => order.status === status,
    sorts: SORTS,
  })
  const reconcile = async (publicId: string) => {
    const waiting = toast.loading("Mengecek ke penyedia pembayaran…")
    const result = await api(`/admin/orders/${publicId}/reconcile`, reconcileSchema, { method: "POST", body: {} })
    if (result.ok) toast.success(`Status pembayaran: ${result.data.providerStatus}`, { id: waiting })
    else toast.error(messageText(result.code), { id: waiting })
    await reload()
  }
  return (
    <ListCard
      title="Pesanan"
      description={NEWEST_ONLY}
      action={
        isSuperAdmin && (
          <Button variant="outline" render={<a href="/api/v1/admin/payments.csv" download />}>
            <DownloadIcon data-icon="inline-start" />
            Unduh rekap
          </Button>
        )
      }
      list={list}
      searchLabel="Cari nomor pesanan, halaman, atau isi"
      filter={{ label: "Status", options: Object.entries(STATUS).map(([status, { label }]) => [status, label] as const) }}
      columns={COLUMNS}
      data={data}
      error={error}
      onRetry={reload}
      empty={<EmptyList text="Belum ada pesanan." />}
      row={(order) => (
        <TableRow key={order.publicId}>
          <TableCell className="min-w-32 whitespace-normal [overflow-wrap:anywhere]">
            <span className="block font-medium">{order.publicId}</span>
            <span className="block text-muted-foreground">{order.pageSlug ? `/u/${order.pageSlug}` : "-"}</span>
          </TableCell>
          <TableCell className="hidden max-w-64 whitespace-normal md:table-cell">{itemsText(order)}</TableCell>
          <TableCell className="tabular-nums">{formatPrice(order.totalAmount, order.currency)}</TableCell>
          <TableCell>
            <Badge variant={STATUS[order.status].variant}>{STATUS[order.status].label}</Badge>
          </TableCell>
          <TableCell className="hidden sm:table-cell">{formatDate(order.createdAt)}</TableCell>
          <TableCell className="text-end">
            {order.status !== "paid" && order.status !== "refunded" && (
              <RowMenu name={order.publicId}>
                <DropdownMenuItem onClick={() => void reconcile(order.publicId)}>
                  <RefreshCwIcon />
                  Cek ke penyedia pembayaran
                </DropdownMenuItem>
              </RowMenu>
            )}
          </TableCell>
        </TableRow>
      )}
    />
  )
}

export function AdminOrdersScreen() {
  return (
    <StaffOnly>
      <OrdersTable />
    </StaffOnly>
  )
}
