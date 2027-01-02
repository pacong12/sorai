import { z } from "zod"
import { CURRENCIES, type Currency } from "@domain/regions"
import { wibDay } from "@domain/wib"
import { useConfirm } from "@/components/confirm"
import { ListCard, type Column } from "@/components/data-list"
import { Button } from "@/components/ui/button"
import { TableCell, TableRow } from "@/components/ui/table"
import { formatPrice } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { EmptyList, useIsSuperAdmin } from "./admin-kit"

const moneySchema = z.object({ currency: z.enum(CURRENCIES), orders: z.number(), sales: z.number(), earned: z.number(), paidOut: z.number() })
const partnersSchema = z.object({ partners: z.array(z.object({ id: z.number(), code: z.string(), partner: z.string(), percent: z.number(), commissionPercent: z.number(), money: z.array(moneySchema) })) })
type Partner = z.infer<typeof partnersSchema>["partners"][number]
type Money = z.infer<typeof moneySchema>

const COLUMNS: Column[] = [
  { label: "Mitra", by: "partner" },
  { label: "Penjualan", by: "orders" },
  { label: "Belum dibayar", className: "text-end" },
]
const SORTS = { partner: ({ partner }: Partner) => partner, orders: ({ money }: Partner) => money.reduce((sum, { orders }) => sum + orders, 0) }
const owed = ({ earned, paidOut }: Money) => earned - paidOut

/** T-115: what every wedding organiser or vendor brought in, and what we still owe them. */
export function PartnersTable() {
  const { data, error, reload } = useApi("/admin/discounts/partners", partnersSchema)
  const canPay = useIsSuperAdmin()
  const { send } = useChange(reload)
  const confirm = useConfirm()
  const list = useList(data?.partners ?? [], { match: ({ partner, code }, query) => `${partner} ${code}`.toLowerCase().includes(query), sorts: SORTS })

  const payOut = ({ id, partner, code }: Partner, amount: number, currency: Currency) =>
    confirm({
      title: `Komisi ${partner} sudah ditransfer?`,
      description: `${formatPrice(amount, currency)} dicatat sebagai pengeluaran di menu Keuangan. Uangnya kamu transfer sendiri.`,
      action: "Catat sudah dibayar",
      destructive: false,
      onConfirm: () => send("/admin/finance/expenses", { method: "POST", body: { day: wibDay(new Date().toISOString()), category: "commission", note: `Komisi ${partner} (${code})`, amount, currency, partnerDiscountId: id }, done: "ok_paid_out" }),
    })

  return (
    <ListCard
      title="Mitra dan komisi"
      description="WO dan vendor yang membagikan kode. Komisi dihitung dari pesanan yang sudah dibayar."
      list={list}
      searchLabel="Cari mitra"
      columns={COLUMNS}
      data={data}
      error={error}
      onRetry={reload}
      empty={<EmptyList text="Belum ada mitra. Isi nama mitra saat menambah diskon." />}
      row={(partner) => (
        <TableRow key={partner.id}>
          <TableCell className="whitespace-normal">
            <span className="block font-medium">{partner.partner}</span>
            <span className="block text-sm text-muted-foreground">
              {partner.code}: diskon {partner.percent}%, komisi {partner.commissionPercent}%
            </span>
          </TableCell>
          <TableCell className="tabular-nums">
            {partner.money.length === 0 && "Belum ada"}
            {partner.money.map((money) => (
              <span key={money.currency} className="block">
                {money.orders} pesanan, {formatPrice(money.sales, money.currency)}
              </span>
            ))}
          </TableCell>
          <TableCell className="text-end tabular-nums">
            {partner.money.map((money) => (
              <span key={money.currency} className="flex flex-wrap items-center justify-end gap-2">
                {formatPrice(owed(money), money.currency)}
                {canPay && owed(money) > 0 && (
                  <Button size="sm" variant="outline" onClick={() => payOut(partner, owed(money), money.currency)}>
                    Sudah dibayar
                  </Button>
                )}
              </span>
            ))}
          </TableCell>
        </TableRow>
      )}
    />
  )
}
