import { useState } from "react"
import { z } from "zod"
import { BILL_ITEMS, INCLUDED_PHOTOS, PRICE_COLUMNS as FIELDS, type BillItem } from "@domain/billing"
import { moneyValue } from "@domain/money"
import { type Region, REGIONS, currencyOf } from "@domain/regions"
import { ListCard, type Column } from "@/components/data-list"
import { FormDialog } from "@/components/form-dialog"
import { TextField } from "@/components/form-fields"
import { TableCell, TableRow } from "@/components/ui/table"
import { useApi, useChange } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { BILL_ITEM_LABEL, CatalogButton, EmptyList, StaffOnly, formatPrice, useIsSuperAdmin } from "./admin-kit"

const listSchema = z.object({ prices: z.record(z.enum(BILL_ITEMS), z.object({ amountIdr: z.number(), usdMid: z.number(), usdHigh: z.number(), myr: z.number(), inr: z.number(), krw: z.number(), eur: z.number() })) })

const WHEN: Record<BillItem, string> = {
  invitation: "Setiap undangan yang terbit",
  card: "Setiap kartu ucapan yang terbit",
  photo: `Per foto yang tampil (sampul, orang, galeri) setelah ${INCLUDED_PHOTOS} foto pertama`,
  music: "Jika halaman memakai lagu",
  theme: "Jika template bertingkat Premium",
  theme3d: "Ditambahkan di atas tema premium jika temanya 3D",
  recipients: "Jika penerima lebih dari 300",
  checkin: "Jika pemilik menyalakan check-in",
  video: "Jika pemilik mengunggah video sendiri (link YouTube tetap gratis)",
  domain: "Jika halaman memakai domain milik pemilik",
  album: "Jika pemilik menyalakan album foto tamu",
  bundle: "Semua untuk satu undangan, kecuali domain. Isi 0 bila tidak dijual",
  unbranded: "Menghilangkan tulisan kecil di kartu gratis. Isi 0 untuk kartu tanpa tulisan"
}

const COLUMNS: Column[] = [
  { label: "Item", by: "name" },
  { label: "Indonesia", by: "price" },
  { label: "Negara menengah", className: "hidden sm:table-cell" },
  { label: "Negara lain", className: "hidden sm:table-cell" },
  { label: "Mata uang sendiri", className: "hidden lg:table-cell" },
  { label: "Aksi", className: "text-end" },
]

type PriceTable = z.infer<typeof listSchema>["prices"]
type Price = PriceTable[BillItem] & { code: BillItem }
const rowsOf = (prices: PriceTable): Price[] => BILL_ITEMS.map((code) => ({ code, ...prices[code] }))
const REGION_LABEL: Record<Region, string> = { id: "Indonesia (Rp)", my: "Malaysia (RM)", in: "India (₹)", kr: "Korea (₩)", eu: "Negara euro (€)", mid: "Negara menengah (US$)", high: "Negara lain (US$)" }
const priceText = (price: Price, region: Region) => (price[FIELDS[region]] === 0 ? "Gratis" : formatPrice(price[FIELDS[region]], currencyOf(region)))
/** Dollars are typed as dollars and kept as cents. */
const smallest = (region: Region) => moneyValue(1, currencyOf(region))
const OWN_MONEY = ["my", "in", "kr", "eu"] as const satisfies readonly Region[]
const readForm = (form: HTMLFormElement) => {
  const typed = new FormData(form)
  return Object.fromEntries(REGIONS.map((region) => [FIELDS[region], Math.round(Number(typed.get(FIELDS[region])) / smallest(region))]))
}
const SORTS = { name: ({ code }: Price) => BILL_ITEM_LABEL[code], price: ({ amountIdr }: Price) => amountIdr }

function PriceDialog({ price, reload, onClose }: { price: Price; reload: () => Promise<void>; onClose: () => void }) {
  const canEdit = useIsSuperAdmin()
  const { send } = useChange(reload)
  return (
    <FormDialog
      title={BILL_ITEM_LABEL[price.code]}
      description={canEdit ? "Berlaku untuk semua halaman yang belum membayar item ini. Isi 0 di semuanya untuk menggratiskan." : "Hanya super admin yang bisa mengubah harga."}
      submitLabel="Simpan"
      onSave={canEdit ? (form) => send(`/admin/prices/${price.code}`, { method: "PUT", body: readForm(form) }) : undefined}
      onClose={onClose}
    >
      {REGIONS.map((region) => (
        <TextField key={region} label={REGION_LABEL[region]} name={FIELDS[region]} type="number" inputMode="decimal" min={0} step={smallest(region)} defaultValue={moneyValue(price[FIELDS[region]], currencyOf(region))} required disabled={!canEdit} />
      ))}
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
            <TableCell className="tabular-nums">
              {priceText(price, "id")}
              <span className="block text-sm text-muted-foreground sm:hidden">
                {priceText(price, "mid")} / {priceText(price, "high")}
              </span>
            </TableCell>
            <TableCell className="hidden tabular-nums sm:table-cell">{priceText(price, "mid")}</TableCell>
            <TableCell className="hidden tabular-nums sm:table-cell">{priceText(price, "high")}</TableCell>
            <TableCell className="hidden tabular-nums lg:table-cell">{price.amountIdr === 0 ? "Gratis" : OWN_MONEY.map((region) => priceText(price, region)).join(", ")}</TableCell>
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
