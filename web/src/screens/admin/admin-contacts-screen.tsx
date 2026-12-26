import { DownloadIcon, MessageCircleIcon } from "lucide-react"
import { z } from "zod"
import { ListCard, type Column } from "@/components/data-list"
import { Button } from "@/components/ui/button"
import { TableCell, TableRow } from "@/components/ui/table"
import { useApi } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { EmptyList, StaffOnly, useIsSuperAdmin } from "./admin-kit"

const contactSchema = z.object({ userId: z.string(), name: z.string(), email: z.string().nullable(), locale: z.string().nullable(), whatsapp: z.string().nullable(), birthday: z.string().nullable(), pages: z.number(), paid: z.number() })
const contactsSchema = z.object({ contacts: z.array(contactSchema) })
type Contact = z.infer<typeof contactSchema>

const COLUMNS: Column[] = [
  { label: "Pelanggan", by: "name" },
  { label: "Ulang tahun", by: "birthday", className: "hidden md:table-cell" },
  { label: "Halaman", by: "pages", className: "hidden sm:table-cell" },
  { label: "Lunas", by: "paid", className: "hidden sm:table-cell" },
  { label: "Aksi", className: "text-end" },
]
const SORTS = {
  name: (contact: Contact) => contact.name,
  birthday: (contact: Contact) => contact.birthday ?? "",
  pages: (contact: Contact) => contact.pages,
  paid: (contact: Contact) => contact.paid,
}
const dayText = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", timeZone: "UTC" })
/** A leap year, so 29 February exists. */
const birthdayText = (birthday: string | null) => (birthday ? dayText.format(new Date(`2024-${birthday}T00:00:00Z`)) : "-")

function ContactsTable() {
  const { data, error, reload } = useApi("/admin/contacts", contactsSchema)
  const list = useList(data?.contacts ?? [], {
    match: (contact, query) => `${contact.name} ${contact.email ?? ""} ${contact.whatsapp ?? ""}`.toLowerCase().includes(query),
    filter: (contact, way) => (way === "email" ? contact.email !== null : contact.whatsapp !== null),
    sorts: SORTS,
  })
  return (
    <ListCard
      title="Kontak"
      description="Pelanggan yang mengizinkan promosi. Email dan nomor hanya tampil bila diizinkan."
      action={
        <Button variant="outline" render={<a href="/api/v1/admin/contacts.csv" download />}>
          <DownloadIcon data-icon="inline-start" />
          Unduh kontak
        </Button>
      }
      list={list}
      searchLabel="Cari nama, email, atau nomor"
      filter={{ label: "Izin", options: [["email", "Email"], ["whatsapp", "WhatsApp"]] }}
      columns={COLUMNS}
      data={data}
      error={error}
      onRetry={reload}
      empty={<EmptyList text="Belum ada pelanggan yang memberi izin." />}
      row={(contact) => (
        <TableRow key={contact.userId}>
          <TableCell className="min-w-40 whitespace-normal [overflow-wrap:anywhere]">
            <span className="block font-medium">{contact.name}</span>
            {contact.email && <span className="block text-muted-foreground">{contact.email}</span>}
            {contact.whatsapp && <span className="block text-muted-foreground">+{contact.whatsapp}</span>}
          </TableCell>
          <TableCell className="hidden md:table-cell">{birthdayText(contact.birthday)}</TableCell>
          <TableCell className="hidden tabular-nums sm:table-cell">{contact.pages}</TableCell>
          <TableCell className="hidden tabular-nums sm:table-cell">{contact.paid}</TableCell>
          <TableCell className="text-end">
            {contact.whatsapp && (
              <Button size="sm" variant="outline" render={<a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" />}>
                <MessageCircleIcon data-icon="inline-start" />
                WhatsApp
              </Button>
            )}
          </TableCell>
        </TableRow>
      )}
    />
  )
}

export function AdminContactsScreen() {
  const isSuperAdmin = useIsSuperAdmin()
  return <StaffOnly>{isSuperAdmin ? <ContactsTable /> : <EmptyList text="Hanya super admin yang bisa melihat kontak pelanggan." />}</StaffOnly>
}
