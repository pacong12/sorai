import { useState } from "react"
import { z } from "zod"
import { ListCard, type Column } from "@/components/data-list"
import { Switch } from "@/components/ui/switch"
import { TableCell, TableRow } from "@/components/ui/table"
import { occasionName } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { EmptyList, StaffOnly, formatDate } from "./admin-kit"

const reviewSchema = z.object({ id: z.number(), name: z.string(), text: z.string(), locale: z.string(), occasion: z.string(), isShown: z.boolean(), updatedAt: z.string(), email: z.string() })
const listSchema = z.object({ reviews: z.array(reviewSchema) })
type Review = z.infer<typeof reviewSchema>

const COLUMNS: Column[] = [
  { label: "Ulasan", by: "time" },
  { label: "Pelanggan", by: "name", className: "hidden md:table-cell" },
  { label: "Tampil", by: "shown", className: "text-end" },
]
const SORTS = { time: (review: Review) => -Date.parse(review.updatedAt), name: (review: Review) => review.name, shown: (review: Review) => (review.isShown ? 1 : 0) }

function ShownSwitch({ review, reload }: { review: Review; reload: () => Promise<void> }) {
  const { send } = useChange(reload)
  const [saving, setSaving] = useState(false)
  const change = async (isShown: boolean) => {
    setSaving(true)
    if (!(await send(`/admin/reviews/${review.id}/shown`, { body: { isShown, updatedAt: review.updatedAt } }))) await reload()
    setSaving(false)
  }
  return <Switch aria-label={`Tampilkan ulasan ${review.name}`} checked={review.isShown} disabled={saving} onCheckedChange={(checked) => void change(checked)} />
}

function ReviewsTable() {
  const { data, error, reload } = useApi("/admin/reviews", listSchema)
  const list = useList(data?.reviews ?? [], {
    match: (review, query) => `${review.name} ${review.email} ${review.text}`.toLowerCase().includes(query),
    filter: (review, value) => review.isShown === (value === "shown"),
    sorts: SORTS,
  })
  return (
    <ListCard
      title="Ulasan"
      description="Baca dulu, lalu tampilkan di beranda. Sembunyikan yang kasar atau memuat data pribadi, bukan yang sekadar kritis."
      list={list}
      searchLabel="Cari nama, email, atau isi"
      filter={{ label: "Status", options: [["waiting", "Belum tampil"], ["shown", "Tampil"]] }}
      columns={COLUMNS}
      data={data}
      error={error}
      onRetry={reload}
      empty={<EmptyList text="Belum ada ulasan." />}
      row={(review) => (
        <TableRow key={review.id}>
          <TableCell className="min-w-48 whitespace-normal [overflow-wrap:anywhere]">
            <span lang={review.locale} dir="auto" className="block">{review.text}</span>
            <span className="block text-sm text-muted-foreground">
              {occasionName(review.occasion)}, {review.locale}, {formatDate(review.updatedAt)}
            </span>
            <span className="block text-sm font-medium md:hidden">{review.name}</span>
          </TableCell>
          <TableCell className="hidden whitespace-normal [overflow-wrap:anywhere] md:table-cell">
            <span className="block font-medium">{review.name}</span>
            <span className="block text-muted-foreground">{review.email}</span>
          </TableCell>
          <TableCell className="text-end">
            <ShownSwitch review={review} reload={reload} />
          </TableCell>
        </TableRow>
      )}
    />
  )
}

export function AdminReviewsScreen() {
  return (
    <StaffOnly>
      <ReviewsTable />
    </StaffOnly>
  )
}
