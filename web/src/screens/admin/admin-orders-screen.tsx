import { toast } from "sonner"
import { z } from "zod"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "@/lib/api"
import { messageText } from "@/lib/messages"
import { EmptyRows, StaffOnly, formatDate, formatRupiah, useAdminData } from "./admin-kit"

const orderSchema = z.object({
  publicId: z.string(),
  status: z.enum(["pending", "paid", "expired", "failed", "refunded"]),
  totalIdr: z.number(),
  planName: z.string(),
  pageSlug: z.string().nullable(),
  createdAt: z.string(),
})
const listSchema = z.object({ orders: z.array(orderSchema) })
const reconcileSchema = z.object({ providerStatus: z.string(), outcome: z.string() })

const STATUS: Record<z.infer<typeof orderSchema>["status"], { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  pending: { label: "Menunggu", variant: "outline" },
  paid: { label: "Lunas", variant: "default" },
  expired: { label: "Kedaluwarsa", variant: "secondary" },
  failed: { label: "Gagal", variant: "destructive" },
  refunded: { label: "Dikembalikan", variant: "secondary" },
}

function OrdersTable() {
  const { data, reload } = useAdminData("/admin/orders", listSchema)
  const reconcile = async (publicId: string) => {
    const result = await api(`/admin/orders/${publicId}/reconcile`, reconcileSchema, { method: "POST", body: {} })
    if (result.ok) toast.success(`Nyecan: ${result.data.providerStatus}`)
    else toast.error(messageText(result.code))
    void reload()
  }
  if (data && data.orders.length === 0) return <EmptyRows text="Belum ada pesanan." />
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Pesanan</TableHead>
            <TableHead>Paket</TableHead>
            <TableHead>Total</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Dibuat</TableHead>
            <TableHead className="sr-only">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(data?.orders ?? []).map((order) => (
            <TableRow key={order.publicId}>
              <TableCell>
                <div className="font-mono text-sm">{order.publicId}</div>
                <div className="text-sm text-muted-foreground">{order.pageSlug ? `/${order.pageSlug}` : "-"}</div>
              </TableCell>
              <TableCell>{order.planName}</TableCell>
              <TableCell className="tabular-nums whitespace-nowrap">{formatRupiah(order.totalIdr)}</TableCell>
              <TableCell>
                <Badge variant={STATUS[order.status].variant}>{STATUS[order.status].label}</Badge>
              </TableCell>
              <TableCell className="whitespace-nowrap">{formatDate(order.createdAt)}</TableCell>
              <TableCell className="text-right">
                {order.status !== "paid" && order.status !== "refunded" && (
                  <Button size="sm" variant="outline" onClick={() => void reconcile(order.publicId)}>
                    Cek ke Nyecan
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export function AdminOrdersScreen() {
  return (
    <StaffOnly>
      <OrdersTable />
    </StaffOnly>
  )
}
