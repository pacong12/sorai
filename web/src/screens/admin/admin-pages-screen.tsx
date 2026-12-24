import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/lib/api"
import { messageText } from "@/lib/messages"
import { EmptyRows, SearchBar, StaffOnly, formatDate, useAdminData } from "./admin-kit"

const pageSchema = z.object({
  id: z.number(),
  slug: z.string(),
  title: z.string(),
  status: z.enum(["draft", "published", "archived", "suspended"]),
  planName: z.string(),
  ownerEmail: z.string().nullable(),
  suspendedReason: z.string().nullable(),
  updatedAt: z.string(),
})
const listSchema = z.object({ pages: z.array(pageSchema) })
const statusSchema = z.object({ status: z.string() })
type AdminPage = z.infer<typeof pageSchema>

const STATUS: Record<AdminPage["status"], { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  draft: { label: "Draf", variant: "outline" },
  published: { label: "Terbit", variant: "default" },
  archived: { label: "Diarsipkan", variant: "secondary" },
  suspended: { label: "Ditangguhkan", variant: "destructive" },
}

function SuspendDialog({ page, onDone }: { page: AdminPage; onDone: () => void }) {
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const result = await api(`/admin/pages/${page.id}/suspend`, statusSchema, { method: "POST", body: { reason } })
    if (!result.ok) return setError(messageText(result.code))
    setOpen(false)
    toast.success(messageText("ok_saved"))
    onDone()
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="destructive" />}>Tangguhkan</DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>Tangguhkan /{page.slug}</DialogTitle>
            <DialogDescription>Halaman tidak bisa dibuka publik. Pemilik melihat alasan ini di editor.</DialogDescription>
          </DialogHeader>
          <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor="reason">Alasan</FieldLabel>
            <Textarea id="reason" value={reason} required minLength={5} maxLength={300} onChange={(event) => setReason(event.target.value)} />
            {error && <FieldError>{error}</FieldError>}
          </Field>
          <DialogFooter>
            <Button type="submit" variant="destructive">
              Tangguhkan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function PageActions({ page, onDone }: { page: AdminPage; onDone: () => void }) {
  const restore = async () => {
    const result = await api(`/admin/pages/${page.id}/restore`, statusSchema, { method: "POST", body: {} })
    if (result.ok) {
      toast.success(messageText("ok_saved"))
      onDone()
    } else toast.error(messageText(result.code))
  }
  if (page.status === "suspended")
    return (
      <Button size="sm" variant="outline" onClick={() => void restore()}>
        Pulihkan
      </Button>
    )
  if (page.status === "draft" || page.status === "published") return <SuspendDialog page={page} onDone={onDone} />
  return null
}

function PagesTable() {
  const [query, setQuery] = useState("")
  const { data, reload } = useAdminData(`/admin/pages?q=${encodeURIComponent(query)}`, listSchema)
  return (
    <div className="flex flex-col gap-4">
      <SearchBar label="Cari alamat, judul, atau email pemilik" onSearch={setQuery} />
      {data && data.pages.length === 0 ? (
        <EmptyRows text="Tidak ada halaman." />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Halaman</TableHead>
                <TableHead>Pemilik</TableHead>
                <TableHead>Paket</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Diubah</TableHead>
                <TableHead className="sr-only">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.pages ?? []).map((page) => (
                <TableRow key={page.id}>
                  <TableCell className="max-w-64">
                    <div className="truncate font-medium">{page.title || page.slug}</div>
                    <div className="truncate text-sm text-muted-foreground">/{page.slug}</div>
                    {page.suspendedReason && <div className="text-sm text-destructive [overflow-wrap:anywhere]">{page.suspendedReason}</div>}
                  </TableCell>
                  <TableCell className="max-w-56 truncate">{page.ownerEmail ?? "-"}</TableCell>
                  <TableCell>{page.planName}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS[page.status].variant}>{STATUS[page.status].label}</Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(page.updatedAt)}</TableCell>
                  <TableCell className="text-right">
                    <PageActions page={page} onDone={() => void reload()} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

export function AdminPagesScreen() {
  return (
    <StaffOnly>
      <PagesTable />
    </StaffOnly>
  )
}
