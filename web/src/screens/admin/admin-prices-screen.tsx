import { useState } from "react"
import { z } from "zod"
import { BILL_ITEMS, type BillItem, type Prices } from "@domain/billing"
import { ListCard, type Column } from "@/components/data-list"
import { FormDialog } from "@/components/form-dialog"
import { TextField } from "@/components/form-fields"
import { TableCell, TableRow } from "@/components/ui/table"
import { useApi, useChange } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { BILL_ITEM_LABEL, CatalogButton, EmptyList, StaffOnly, formatRupiah, useIsSuperAdmin } from "./admin-kit"

const listSchema = z.object({ prices: z.record(z.enum(BILL_ITEMS), z.number()) })

const WHEN: Record<BillItem, string> = {
  invitation: "Setiap undangan yang terbit",
  card: "Setiap kartu ucapan yang terbit",
  photo: "Per foto yang tampil: sampul, orang, dan galeri",
  music: "Jika halaman memakai lagu",
  theme: "Jika template bertingkat Premium",
  recipients: "Jika penerima lebih dari 300",
  checkin: "Jika pemilik menyalakan check-in",
}

const COLUMNS: Column[] = [
  { label: "Item", by: "name" },
  { label: "Harga", by: "price" },
  { label: "Aksi", className: "text-end" },
]

type Price = { code: BillItem; amountIdr: number }
const rowsOf = (prices: Prices): Price[] => BILL_ITEMS.map((code) => ({ code, amountIdr: prices[code] }))
const SORTS = { name: ({ code }: Price) => BILL_ITEM_LABEL[code], price: ({ amountIdr }: Price) => amountIdr }

function PriceDialog({ price, reload, onClose }: { price: Price; reload: () => Promise<void>; onClose: () => void }) {
  const canEdit = useIsSuperAdmin()
  const { send } = useChange(reload)
  return (
    <FormDialog
      title={BILL_ITEM_LABEL[price.code]}
      description={canEdit ? "Berlaku untuk semua halaman yang belum membayar item ini. Isi 0 untuk menggratiskan." : "Hanya super admin yang bisa mengubah harga."}
      submitLabel="Simpan"
      onSave={canEdit ? (form) => send(`/admin/prices/${price.code}`, { method: "PUT", body: { amountIdr: Number(new FormData(form).get("amountIdr")) } }) : undefined}
      onClose={onClose}
    >
      <TextField label="Harga (Rp)" name="amountIdr" type="number" inputMode="numeric" min={0} step={1} defaultValue={price.amountIdr} required disabled={!canEdit} />
    </FormDialog>
  )
}

function PricesTable() {
  const { data, error, reload } = useApi("/admin/prices", listSchema)
  const [open, setOpen] = useState<Price | null>(null)
  const list = useList(data ? rowsOf(data.prices) : [], { match: ({ code }, query) => `${BILL_ITEM_LABEL[code]} ${WHEN[code]}`.toLowerCase().includes(query), sorts: SORTS })
  return (
    <>
      <ListCard
        title="Harga"
        description="Tagihan halaman dihitung dari item yang dipakai."
        list={list}
        searchLabel="Cari item"
        columns={COLUMNS}
        data={data}
        error={error}
        onRetry={reload}
        empty={<EmptyList text="Belum ada harga." />}
        row={(price) => (
          <TableRow key={price.code}>
            <TableCell className="min-w-28 whitespace-normal">
              <span className="block font-medium">{BILL_ITEM_LABEL[price.code]}</span>
              <span className="block text-muted-foreground">{WHEN[price.code]}</span>
            </TableCell>
            <TableCell className="tabular-nums">{price.amountIdr === 0 ? "Gratis" : formatRupiah(price.amountIdr)}</TableCell>
            <TableCell className="text-end">
              <CatalogButton name={BILL_ITEM_LABEL[price.code]} onClick={() => setOpen(price)} />
            </TableCell>
          </TableRow>
        )}
      />
      {open && <PriceDialog price={open} reload={reload} onClose={() => setOpen(null)} />}
    </>
  )
}

export function AdminPricesScreen() {
  return (
    <StaffOnly>
      <PricesTable />
    </StaffOnly>
  )
}
