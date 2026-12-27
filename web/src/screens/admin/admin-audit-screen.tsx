import { z } from "zod"
import { ListCard, type Column } from "@/components/data-list"
import { TableCell, TableRow } from "@/components/ui/table"
import { useApi } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { EmptyList, NEWEST_ONLY, StaffOnly, formatDate } from "./admin-kit"

const entrySchema = z.object({ id: z.number(), action: z.string(), entityType: z.string(), entityId: z.string(), metaJson: z.string(), createdAt: z.string(), actorEmail: z.string().nullable() })
const listSchema = z.object({ entries: z.array(entrySchema) })

const ACTIONS: Record<string, string> = {
  "page.suspend": "Tangguhkan halaman",
  "page.restore": "Pulihkan halaman",
  "user.role": "Ubah role",
  "order.reconcile": "Cek pesanan ke penyedia pembayaran",
  "order.export": "Unduh rekap pembayaran",
  "contact.export": "Unduh kontak pelanggan",
  "plan.update": "Ubah paket",
  "price.update": "Ubah harga",
  "template.create": "Tambah template",
  "template.delete": "Hapus template",
  "template.update": "Ubah template",
  "discount.create": "Tambah diskon",
  "discount.update": "Ubah diskon",
  "discount.delete": "Hapus diskon",
  "review.show": "Tampilkan ulasan",
  "review.hide": "Sembunyikan ulasan",
  "expense.create": "Tambah pengeluaran",
  "expense.update": "Ubah pengeluaran",
  "expense.delete": "Hapus pengeluaran",
  "finance.export": "Unduh buku kas",
  "music.add": "Tambah lagu",
  "music.toggle": "Ubah status lagu",
}

type Values = Record<string, unknown>
const isValues = (value: unknown): value is Values => typeof value === "object" && value !== null && !Array.isArray(value)
const text = (value: unknown) => (Array.isArray(value) ? value.join(", ") : String(value ?? "-"))

/** `{before, after}` becomes only what changed; anything else is listed as it is. */
function detail(metaJson: string): string {
  const meta: unknown = JSON.parse(metaJson)
  if (!isValues(meta)) return ""
  const { before, after } = meta
  if (!isValues(after)) return listed(meta)
  if (!isValues(before)) return listed(after)
  return Object.keys(after)
    .filter((key) => text(before[key]) !== text(after[key]))
    .map((key) => `${key}: ${text(before[key])} → ${text(after[key])}`)
    .join(" · ")
}

const listed = (values: Values) =>
  Object.entries(values)
    .map(([key, value]) => `${key}: ${text(value)}`)
    .join(" · ")

type Entry = z.infer<typeof entrySchema>
const actionLabel = (entry: Entry) => ACTIONS[entry.action] ?? entry.action

const COLUMNS: Column[] = [
  { label: "Waktu", by: "time" },
  { label: "Admin", by: "admin", className: "hidden md:table-cell" },
  { label: "Aksi", by: "action" },
  { label: "Data", className: "hidden sm:table-cell" },
]
const SORTS = { time: (entry: Entry) => entry.id, admin: (entry: Entry) => entry.actorEmail ?? "", action: actionLabel }

/** Read-only: audit_logs rejects UPDATE and DELETE at the database. */
function AuditTable() {
  const { data, error, reload } = useApi("/admin/audit", listSchema)
  const list = useList(data?.entries ?? [], {
    match: (entry, query) => `${entry.actorEmail ?? ""} ${actionLabel(entry)} ${entry.entityType} ${entry.entityId} ${entry.metaJson}`.toLowerCase().includes(query),
    filter: (entry, action) => entry.action === action,
    sorts: SORTS,
  })
  return (
    <ListCard
      title="Audit log"
      description={`Catatan tindakan admin; tidak bisa diubah atau dihapus. ${NEWEST_ONLY}`}
      list={list}
      searchLabel="Cari admin, aksi, atau data"
      filter={{ label: "Aksi", options: Object.entries(ACTIONS) }}
      columns={COLUMNS}
      data={data}
      error={error}
      onRetry={reload}
      empty={<EmptyList text="Belum ada catatan." />}
      row={(entry) => (
        <TableRow key={entry.id}>
          <TableCell className="whitespace-normal">{formatDate(entry.createdAt)}</TableCell>
          <TableCell className="hidden max-w-56 truncate md:table-cell">{entry.actorEmail ?? "-"}</TableCell>
          <TableCell className="whitespace-normal [overflow-wrap:anywhere]">
            <span className="block">{actionLabel(entry)}</span>
            <span className="block text-muted-foreground">
              {entry.entityType} {entry.entityId}
            </span>
            <span className="block text-muted-foreground md:hidden">{entry.actorEmail ?? "-"}</span>
            <span className="block text-muted-foreground sm:hidden">{detail(entry.metaJson)}</span>
          </TableCell>
          <TableCell className="hidden max-w-80 whitespace-normal [overflow-wrap:anywhere] sm:table-cell">{detail(entry.metaJson)}</TableCell>
        </TableRow>
      )}
    />
  )
}

export function AdminAuditScreen() {
  return (
    <StaffOnly>
      <AuditTable />
    </StaffOnly>
  )
}
