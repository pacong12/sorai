import { contentOf, partBeforeGallery, type CoverPhoto, type PagePart } from "@domain/occasion-content"
import { formatChoices, type PageFormat } from "@domain/page-formats"
import { OCCASIONS, PERSON_ROLE_LABELS } from "@domain/occasions"
import { z } from "zod"
import { ListCard, type Column } from "@/components/data-list"
import { TableCell, TableRow } from "@/components/ui/table"
import { useApi } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { StaffOnly } from "./admin-kit"
import { KIND_LABEL } from "./template-form"

const countsSchema = z.object({ occasions: z.array(z.object({ occasion: z.string(), pages: z.number() })) })

const FRAME: Record<CoverPhoto["frame"], string> = { arch: "lengkung", circle: "lingkaran", portrait: "potret", polaroid: "polaroid", wide: "melebar" }
const BEFORE_GALLERY = { people: "orang", events: "acara", stories: "cerita" }
/** Parts only some occasions have. */
const SPECIAL_PARTS: Partial<Record<PagePart, string>> = {
  quote: "ayat atau kutipan",
  facts: "data khusus",
  years: "tahun ke berapa",
  purpose: "tujuan syukuran",
  prayer: "doa",
  agenda: "susunan acara",
  bring: "yang perlu dibawa",
  contact: "kontak panitia",
  giftIdeas: "ide kado",
  apology: "permohonan maaf",
  hopes: "harapan",
  highlights: "kilas balik",
  reason: "alasan berterima kasih",
}

/** The one line a card sets large. */
const CARD_LINE: Record<string, readonly string[]> = { lunar_new_year: ["shio"], congratulations: ["pencapaian"], birthday_card: ["usia"] }
const FORMAT_LABEL: Record<PageFormat, string> = { wrapped: "rangkuman angka", scroll: "halaman panjang", sheet: "satu lembar", poster: "poster", envelope: "amplop", fold: "kartu lipat", story: "story", ticket: "tiket", book: "buku", cake: "kue ulang tahun", canvas: "desain sendiri" }

const ROWS = Object.entries(OCCASIONS).map(([occasion, { kind, label, personRoles }]) => {
  const { cover, parts } = contentOf(occasion)
  const special = parts.flatMap((part) => SPECIAL_PARTS[part] ?? [])
  const isCard = kind === "card"
  return {
    occasion,
    kind,
    label,
    people: isCard ? "Pengirim" : personRoles.map((role) => PERSON_ROLE_LABELS[role]).join(", "),
    special: (isCard ? ["pesan ucapan", ...(CARD_LINE[occasion] ?? []), ...special] : special).join(", "),
    formats: formatChoices(occasion).map((format) => FORMAT_LABEL[format]).join(", "),
    photos: `Sampul ${FRAME[cover.frame]} di ${cover.place === "above" ? "atas" : "bawah"} judul${isCard ? "" : `, galeri setelah ${BEFORE_GALLERY[partBeforeGallery(occasion) ?? "people"]}`}`,
  }
})
type OccasionRow = (typeof ROWS)[number]

const COLUMNS: Column[] = [
  { label: "Momen", by: "label" },
  { label: "Orang", className: "hidden lg:table-cell" },
  { label: "Isi khusus", className: "hidden md:table-cell" },
  { label: "Format", className: "hidden md:table-cell" },
  { label: "Posisi foto", className: "hidden md:table-cell" },
  { label: "Halaman", by: "pages", className: "text-end" },
]

function OccasionsTable() {
  const { data, error, reload } = useApi("/admin/occasions", countsSchema)
  const pagesOf = (row: OccasionRow) => data?.occasions.find(({ occasion }) => occasion === row.occasion)?.pages ?? 0
  const list = useList(data ? ROWS : [], {
    match: (row, query) => `${row.label} ${row.people} ${row.special} ${row.formats}`.toLowerCase().includes(query),
    filter: (row, kind) => row.kind === kind,
    sorts: { label: (row: OccasionRow) => row.label, pages: pagesOf },
  })
  return (
    <ListCard
      title="Momen"
      description="Isi, format, dan posisi foto tiap jenis undangan dan kartu. Diatur lewat kode, jadi di sini hanya bisa dilihat."
      list={list}
      searchLabel="Cari momen atau isinya"
      filter={{ label: "Jenis", options: Object.entries(KIND_LABEL) }}
      columns={COLUMNS}
      data={data}
      error={error}
      onRetry={reload}
      row={(row) => (
        <TableRow key={row.occasion}>
          <TableCell className="min-w-40 whitespace-normal">
            <span className="block font-medium">{row.label}</span>
            <span className="block text-muted-foreground">{KIND_LABEL[row.kind]}</span>
            <span className="block text-muted-foreground md:hidden">{row.special}</span>
            <span className="block text-muted-foreground md:hidden">{row.formats}</span>
            <span className="block text-muted-foreground md:hidden">{row.photos}</span>
          </TableCell>
          <TableCell className="hidden whitespace-normal lg:table-cell">{row.people}</TableCell>
          <TableCell className="hidden whitespace-normal md:table-cell">{row.special}</TableCell>
          <TableCell className="hidden whitespace-normal md:table-cell">{row.formats}</TableCell>
          <TableCell className="hidden whitespace-normal md:table-cell">{row.photos}</TableCell>
          <TableCell className="text-end tabular-nums">{pagesOf(row)}</TableCell>
        </TableRow>
      )}
    />
  )
}

export function AdminOccasionsScreen() {
  return (
    <StaffOnly>
      <OccasionsTable />
    </StaffOnly>
  )
}
