import { useState } from "react"
import { z } from "zod"
import { endsAt, isRunning, MAX_COMMISSION, MAX_PERCENT, MIN_PERCENT, startsAt } from "@domain/discounts"
import { useConfirm } from "@/components/confirm"
import { DateField } from "@/components/date-field"
import { ListCard, type Column } from "@/components/data-list"
import { FormDialog } from "@/components/form-dialog"
import { CheckboxField, formValues, TextField } from "@/components/form-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TableCell, TableRow } from "@/components/ui/table"
import { PartnersTable } from "./partners-table"
import { useApi, useChange } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { CatalogButton, EmptyList, StaffOnly, useIsSuperAdmin } from "./admin-kit"

const discountSchema = z.object({ id: z.number(), code: z.string(), percent: z.number(), firstDay: z.string(), lastDay: z.string(), maxUses: z.number().nullable(), isPublic: z.boolean(), isActive: z.boolean(), partner: z.string().nullable(), commissionPercent: z.number(), uses: z.number() })
const listSchema = z.object({ discounts: z.array(discountSchema) })
type Discount = z.infer<typeof discountSchema>

const COLUMNS: Column[] = [
  { label: "Kode", by: "code" },
  { label: "Masa berlaku", by: "lastDay", className: "hidden sm:table-cell" },
  { label: "Dipakai", by: "uses" },
  { label: "Aksi", className: "text-end" },
]
const SORTS = { code: ({ code }: Discount) => code, lastDay: ({ lastDay }: Discount) => lastDay, uses: ({ uses }: Discount) => uses }
const dayText = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" })
const periodOf = ({ firstDay, lastDay }: Discount) => `${dayText.format(new Date(firstDay))} sampai ${dayText.format(new Date(lastDay))}`

function statusOf(discount: Discount): string {
  const now = new Date().toISOString()
  if (!discount.isActive) return "Nonaktif"
  if (discount.maxUses !== null && discount.uses >= discount.maxUses) return "Habis"
  if (isRunning(discount, now)) return "Berjalan"
  return startsAt(discount) > Date.parse(now) ? "Belum mulai" : endsAt(discount) <= Date.parse(now) ? "Berakhir" : "Berjalan"
}

const bodyOf = (form: HTMLFormElement) => {
  const { percent, firstDay, lastDay, maxUses, partner = "", commissionPercent } = formValues(form)
  const chosen = new FormData(form)
  return { percent: Number(percent), firstDay, lastDay, maxUses: maxUses ? Number(maxUses) : null, isPublic: chosen.has("isPublic"), isActive: chosen.has("isActive"), partner, commissionPercent: Number(commissionPercent || 0) }
}

function DiscountFields({ discount, disabled = false }: { discount?: Discount; disabled?: boolean }) {
  return (
    <>
      <TextField label="Diskon (%)" name="percent" type="number" inputMode="numeric" min={MIN_PERCENT} max={MAX_PERCENT} step={1} required defaultValue={discount?.percent} disabled={disabled} />
      <DateField label="Hari pertama" name="firstDay" required defaultValue={discount?.firstDay} disabled={disabled} />
      <DateField label="Hari terakhir" name="lastDay" required defaultValue={discount?.lastDay} disabled={disabled} />
      <TextField label="Batas pemakaian (kosongkan bila tanpa batas)" name="maxUses" type="number" inputMode="numeric" min={1} step={1} defaultValue={discount?.maxUses ?? ""} disabled={disabled} />
      <TextField label="Mitra, misalnya nama WO atau vendor (kosongkan bila kode kita sendiri)" name="partner" maxLength={80} autoComplete="off" defaultValue={discount?.partner ?? ""} disabled={disabled} />
      <TextField label="Komisi mitra (% dari yang dibayar pelanggan)" name="commissionPercent" type="number" inputMode="numeric" min={0} max={MAX_COMMISSION} step={1} defaultValue={discount?.commissionPercent ?? 0} disabled={disabled} />
      <CheckboxField label="Promo untuk semua orang: tanpa kode, harga normal dicoret di situs (paling lama 60 hari)" name="isPublic" defaultChecked={discount?.isPublic ?? false} disabled={disabled} />
      <CheckboxField label="Aktif" name="isActive" defaultChecked={discount?.isActive ?? true} disabled={disabled} />
    </>
  )
}

function DiscountDialog({ discount, reload, onClose }: { discount: Discount; reload: () => Promise<void>; onClose: () => void }) {
  const canEdit = useIsSuperAdmin()
  const { send } = useChange(reload)
  const confirm = useConfirm()
  const remove = () =>
    confirm({ title: `Hapus ${discount.code}?`, description: "Kode ini belum pernah dipakai membayar, jadi boleh dihapus.", action: "Hapus", onConfirm: async () => {
      const done = await send(`/admin/discounts/${discount.id}`, { method: "DELETE", done: "ok_deleted" })
      if (done) onClose()
      return done
    } })
  return (
    <FormDialog title={discount.code} description={canEdit ? "Pesanan yang sudah dibuat tetap memakai harga lamanya." : "Hanya super admin yang bisa mengubah diskon."} submitLabel="Simpan" onSave={canEdit ? (form) => send(`/admin/discounts/${discount.id}`, { method: "PUT", body: bodyOf(form) }) : undefined} onClose={onClose}>
      <DiscountFields discount={discount} disabled={!canEdit} />
      {canEdit && discount.uses === 0 && (
        <Button type="button" variant="outline" className="self-start" onClick={remove}>
          Hapus kode
        </Button>
      )}
    </FormDialog>
  )
}

function AddDialog({ reload }: { reload: () => Promise<void> }) {
  const { send } = useChange(reload)
  return (
    <FormDialog title="Tambah diskon" description="Potongan dihitung dari semua isi tagihan. Diskon tidak digabung; yang terbesar dipakai." submitLabel="Simpan" trigger={<Button>Tambah diskon</Button>} onSave={(form) => send("/admin/discounts", { body: { code: formValues(form).code, ...bodyOf(form) } })}>
      <TextField label="Kode (4 sampai 20 huruf atau angka)" name="code" required minLength={4} maxLength={20} pattern="[A-Za-z0-9]+" autoComplete="off" />
      <DiscountFields />
    </FormDialog>
  )
}

function DiscountsTable() {
  const { data, error, reload } = useApi("/admin/discounts", listSchema)
  const canEdit = useIsSuperAdmin()
  const [open, setOpen] = useState<Discount | null>(null)
  const list = useList(data?.discounts ?? [], { match: ({ code, partner }, query) => `${code} ${partner ?? ""}`.toLowerCase().includes(query), sorts: SORTS })
  return (
    <>
      <ListCard
        title="Diskon"
        description="Kode untuk dibagikan, atau promo dengan harga coret untuk semua orang."
        action={canEdit && <AddDialog reload={reload} />}
        list={list}
        searchLabel="Cari kode"
        columns={COLUMNS}
        data={data}
        error={error}
        onRetry={reload}
        empty={<EmptyList text="Belum ada diskon." />}
        row={(discount) => (
          <TableRow key={discount.id}>
            <TableCell className="whitespace-normal">
              <span className="block font-medium">
                {discount.code}, {discount.percent}%
              </span>
              <span className="mt-1 flex flex-wrap gap-1">
                <Badge variant={statusOf(discount) === "Berjalan" ? "default" : "outline"}>{statusOf(discount)}</Badge>
                {discount.partner && <Badge variant="secondary">Mitra: {discount.partner}</Badge>}
                {discount.isPublic && <Badge variant="secondary">Untuk semua orang</Badge>}
              </span>
              <span className="block text-sm text-muted-foreground sm:hidden">{periodOf(discount)}</span>
            </TableCell>
            <TableCell className="hidden sm:table-cell">{periodOf(discount)}</TableCell>
            <TableCell className="tabular-nums">
              {discount.uses}
              {discount.maxUses !== null && ` dari ${discount.maxUses}`}
            </TableCell>
            <TableCell className="text-end">
              <CatalogButton name={discount.code} onClick={() => setOpen(discount)} />
            </TableCell>
          </TableRow>
        )}
      />
      {open && <DiscountDialog discount={open} reload={reload} onClose={() => setOpen(null)} />}
    </>
  )
}

export function AdminDiscountsScreen() {
  return (
    <StaffOnly>
      <div className="flex flex-col gap-6">
        <DiscountsTable />
        <PartnersTable />
      </div>
    </StaffOnly>
  )
}
