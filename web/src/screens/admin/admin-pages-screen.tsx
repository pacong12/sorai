import { BanIcon, ExternalLinkIcon, RotateCcwIcon } from "lucide-react"
import { useState } from "react"
import { z } from "zod"
import { useConfirm } from "@/components/confirm"
import { ListCard, RowMenu, type Column } from "@/components/data-list"
import { FormDialog } from "@/components/form-dialog"
import { formValues, TextAreaField } from "@/components/form-fields"
import { PageStatusBadge } from "@/components/page-status-badge"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { TableCell, TableRow } from "@/components/ui/table"
import { CURRENCIES } from "@domain/regions"
import { m, occasionName } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { useList, useSettled } from "@/lib/use-list"
import { StaffOnly, formatDate, formatPrice } from "./admin-kit"

const pageSchema = z.object({
  id: z.number(),
  slug: z.string(),
  title: z.string(),
  occasion: z.string(),
  status: z.enum(["draft", "published", "archived", "suspended"]),
  paid: z.record(z.enum(CURRENCIES), z.number()),
  ownerEmail: z.string().nullable(),
  suspendedReason: z.string().nullable(),
  updatedAt: z.string(),
})
const listSchema = z.object({ pages: z.array(pageSchema) })
type AdminPage = z.infer<typeof pageSchema>

const COLUMNS: Column[] = [
  { label: "Halaman", by: "title" },
  { label: "Momen", by: "occasion", className: "hidden md:table-cell" },
  { label: "Pemilik", by: "owner", className: "hidden lg:table-cell" },
  { label: "Dibayar", by: "paid", className: "hidden md:table-cell" },
  { label: "Status", by: "status" },
  { label: "Diubah", by: "updated", className: "hidden sm:table-cell" },
  { label: "Aksi", className: "text-end" },
]
const paidText = ({ paid }: AdminPage) => CURRENCIES.filter((currency) => paid[currency] > 0).map((currency) => formatPrice(paid[currency], currency)).join(" + ") || "-"

const SORTS = {
  title: (page: AdminPage) => page.title || page.slug,
  occasion: (page: AdminPage) => occasionName(page.occasion),
  owner: (page: AdminPage) => page.ownerEmail ?? "",
  paid: (page: AdminPage) => page.paid.IDR,
  status: (page: AdminPage) => m.pageStatus[page.status],
  updated: (page: AdminPage) => page.updatedAt,
}

function SuspendDialog({ page, reload, onClose }: { page: AdminPage; reload: () => Promise<void>; onClose: () => void }) {
  const { send } = useChange(reload)
  return (
    <FormDialog
      title={`Tangguhkan /${page.slug}?`}
      description="Halaman tidak bisa dibuka publik. Pemilik melihat alasan ini di dashboard."
      submitLabel="Tangguhkan"
      destructive
      onSave={(form) => send(`/admin/pages/${page.id}/suspend`, { body: formValues(form), done: "ok_suspended" })}
      onClose={onClose}
    >
      <TextAreaField label="Alasan" name="reason" required minLength={5} maxLength={300} />
    </FormDialog>
  )
}

function PageRow({ page, reload, onSuspend }: { page: AdminPage; reload: () => Promise<void>; onSuspend: () => void }) {
  const confirm = useConfirm()
  const { send } = useChange(reload)
  const restore = () =>
    confirm({
      title: `Pulihkan /${page.slug}?`,
      description: "Halaman kembali menjadi draf. Pemilik perlu menerbitkannya lagi.",
      action: "Pulihkan",
      destructive: false,
      onConfirm: () => send(`/admin/pages/${page.id}/restore`, { body: {}, done: "ok_restored" }),
    })
  const canSuspend = page.status === "draft" || page.status === "published"
  return (
    <TableRow>
      <TableCell className="max-w-64 min-w-36 whitespace-normal [overflow-wrap:anywhere]">
        <span className="block font-medium">{page.title || page.slug}</span>
        <span className="block text-muted-foreground">/u/{page.slug}</span>
        <span className="block text-muted-foreground lg:hidden">{page.ownerEmail ?? "-"}</span>
        {page.suspendedReason && <span className="block text-destructive">{page.suspendedReason}</span>}
      </TableCell>
      <TableCell className="hidden md:table-cell">{occasionName(page.occasion)}</TableCell>
      <TableCell className="hidden max-w-56 truncate lg:table-cell">{page.ownerEmail ?? "-"}</TableCell>
      <TableCell className="hidden tabular-nums md:table-cell">{paidText(page)}</TableCell>
      <TableCell>
        <PageStatusBadge status={page.status} />
      </TableCell>
      <TableCell className="hidden sm:table-cell">{formatDate(page.updatedAt)}</TableCell>
      <TableCell className="text-end">
        {page.status !== "archived" && (
          <RowMenu name={page.title || page.slug}>
            {page.status === "published" && (
              <DropdownMenuItem render={<a href={`/u/${page.slug}`} target="_blank" rel="noopener" />}>
                <ExternalLinkIcon />
                Buka halaman
              </DropdownMenuItem>
            )}
            {canSuspend && (
              <DropdownMenuItem variant="destructive" onClick={onSuspend}>
                <BanIcon />
                Tangguhkan
              </DropdownMenuItem>
            )}
            {page.status === "suspended" && (
              <DropdownMenuItem onClick={restore}>
                <RotateCcwIcon />
                Pulihkan
              </DropdownMenuItem>
            )}
          </RowMenu>
        )}
      </TableCell>
    </TableRow>
  )
}

function PagesTable() {
  const search = useState("")
  const query = useSettled(search[0].trim())
  const { data, error, reload } = useApi(`/admin/pages?q=${encodeURIComponent(query)}`, listSchema)
  const [suspending, setSuspending] = useState<AdminPage | null>(null)
  const list = useList(data?.pages ?? [], { search, filter: (page, status) => page.status === status, sorts: SORTS })
  return (
    <>
      <ListCard
        title="Semua halaman"
        description="Undangan dan kartu ucapan semua pelanggan. Tabel memuat 500 yang terakhir diubah; pencarian mencakup semuanya."
        list={list}
        searchLabel="Cari alamat, judul, atau email pemilik"
        filter={{ label: "Status", options: Object.entries(m.pageStatus) }}
        columns={COLUMNS}
        data={data}
        error={error}
        onRetry={reload}
        row={(page) => <PageRow key={page.id} page={page} reload={reload} onSuspend={() => setSuspending(page)} />}
      />
      {suspending && <SuspendDialog page={suspending} reload={reload} onClose={() => setSuspending(null)} />}
    </>
  )
}

export function AdminPagesScreen() {
  return (
    <StaffOnly>
      <PagesTable />
    </StaffOnly>
  )
}
