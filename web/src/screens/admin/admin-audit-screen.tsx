import { z } from "zod"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EmptyRows, StaffOnly, formatDate, useAdminData } from "./admin-kit"

const entrySchema = z.object({ id: z.number(), action: z.string(), entityType: z.string(), entityId: z.string(), metaJson: z.string(), createdAt: z.string(), actorEmail: z.string().nullable() })
const listSchema = z.object({ entries: z.array(entrySchema) })

const ACTIONS: Record<string, string> = {
  "page.suspend": "Tangguhkan halaman",
  "page.restore": "Pulihkan halaman",
  "user.role": "Ubah role",
  "order.reconcile": "Cek pesanan ke Nyecan",
  "music.add": "Tambah lagu",
  "music.toggle": "Ubah status lagu",
}

function detail(metaJson: string): string {
  try {
    const meta: unknown = JSON.parse(metaJson)
    if (typeof meta !== "object" || meta === null) return ""
    return Object.entries(meta)
      .map(([key, value]) => `${key}: ${String(value)}`)
      .join(" · ")
  } catch {
    return ""
  }
}

/** Read-only: audit_logs rejects UPDATE and DELETE at the database. */
function AuditTable() {
  const { data } = useAdminData("/admin/audit", listSchema)
  if (data && data.entries.length === 0) return <EmptyRows text="Belum ada catatan." />
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Waktu</TableHead>
            <TableHead>Admin</TableHead>
            <TableHead>Aksi</TableHead>
            <TableHead>Data</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(data?.entries ?? []).map((entry) => (
            <TableRow key={entry.id}>
              <TableCell className="whitespace-nowrap">{formatDate(entry.createdAt)}</TableCell>
              <TableCell className="max-w-56 truncate">{entry.actorEmail ?? "-"}</TableCell>
              <TableCell>
                <div>{ACTIONS[entry.action] ?? entry.action}</div>
                <div className="text-sm text-muted-foreground">
                  {entry.entityType} {entry.entityId}
                </div>
              </TableCell>
              <TableCell className="max-w-80 text-sm whitespace-normal [overflow-wrap:anywhere]">{detail(entry.metaJson)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export function AdminAuditScreen() {
  return (
    <StaffOnly>
      <AuditTable />
    </StaffOnly>
  )
}
