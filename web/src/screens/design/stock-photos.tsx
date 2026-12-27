import { SearchIcon } from "lucide-react"
import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { STOCK_SITE } from "@domain/stock"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { api } from "@/lib/api"
import { messageText } from "@/lib/i18n"
import type { Asset } from "./add-panels"
import { Part } from "./fields"
import { t } from "./texts"

const foundSchema = z.object({ photos: z.array(z.object({ id: z.number(), by: z.string(), url: z.url({ protocol: /^https$/ }), alt: z.string(), preview: z.string() })), hasMore: z.boolean() })
const takenSchema = z.object({ storageKey: z.string(), width: z.number(), height: z.number() })
type Found = z.infer<typeof foundSchema>
type Search = Found & { query: string; page: number }

/** T-116: free photos from Pexels. A chosen one is copied to the account, so the card does not depend on them. */
export function StockPhotos({ onTaken }: { onTaken: (asset: Asset) => void }) {
  const [found, setFound] = useState<Search | null>(null)
  const [busy, setBusy] = useState<"search" | number | null>(null)
  const field = useRef<HTMLInputElement>(null)
  const search = async (query: string, page: number) => {
    setBusy("search")
    const result = await api(`/stock?${new URLSearchParams({ query, page: String(page) })}`, foundSchema)
    setBusy(null)
    if (!result.ok) return void toast.error(messageText(result.code))
    const { photos, hasMore } = result.data
    setFound((before) => {
      const shown = page === 1 ? [] : (before?.photos ?? [])
      const known = new Set(shown.map(({ id }) => id))
      return { query, page, hasMore, photos: [...shown, ...photos.filter(({ id }) => !known.has(id))] }
    })
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const query = field.current?.value.trim() ?? ""
    if (query.length >= 2) void search(query, 1)
  }
  const take = async (id: number) => {
    setBusy(id)
    const result = await api("/stock", takenSchema, { method: "POST", body: { id } })
    setBusy(null)
    if (result.ok) onTaken({ ...result.data, isMine: true })
    else toast.error(messageText(result.code))
  }
  return (
    <Part title={t.stock}>
      <form role="search" className="flex gap-2" onSubmit={submit}>
        <Input ref={field} type="search" name="query" aria-label={t.stockSearch} placeholder={t.stockSearch} minLength={2} maxLength={60} required className="h-10" />
        <Button type="submit" size="icon" className="size-10" disabled={busy !== null} aria-label={t.stockSearch}>{busy === "search" ? <Spinner /> : <SearchIcon />}</Button>
      </form>
      {found?.photos.length === 0 && <p role="status" className="text-sm text-muted-foreground">{t.stockNone}</p>}
      {found && found.photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-2">
          {found.photos.map(({ id, by, url, alt, preview }) => (
            <li key={id} className="flex min-w-0 flex-col gap-1">
              <Button variant="outline" disabled={busy !== null} aria-label={`${t.stockUse}: ${alt || by}`} className="aspect-square h-auto w-full overflow-hidden p-0" onClick={() => void take(id)}>
                {busy === id ? <Spinner /> : <img src={preview} alt="" loading="lazy" referrerPolicy="no-referrer" draggable={false} className="size-full object-cover" />}
              </Button>
              <a href={url} target="_blank" rel="noopener noreferrer" className="truncate text-xs text-muted-foreground underline underline-offset-2"><bdi>{by}</bdi></a>
            </li>
          ))}
        </ul>
      )}
      {found?.hasMore && <Button variant="outline" disabled={busy !== null} onClick={() => void search(found.query, found.page + 1)}>{t.stockMore}</Button>}
      <p className="text-sm text-muted-foreground">
        {t.stockHint} <a href={STOCK_SITE} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Pexels</a>
      </p>
    </Part>
  )
}
