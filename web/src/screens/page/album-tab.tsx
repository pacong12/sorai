import { DownloadIcon } from "lucide-react"
import { z } from "zod"
import { deletion, useConfirm } from "@/components/confirm"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { extraPrice, m } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { BillNotice } from "./bill-tab"
import { Hint, Section, TabState, usePage } from "./page-kit"
import { QrSection } from "./qr-section"

const albumSchema = z.object({
  hasAlbum: z.boolean(),
  isPaid: z.boolean(),
  url: z.string(),
  photos: z.array(z.object({ id: z.number(), name: z.string(), storageKey: z.string(), isShown: z.boolean() })),
})
type GuestPhoto = z.infer<typeof albumSchema>["photos"][number]
type Reload = { reload: () => Promise<void> }

function GuestPhotoCard({ photo, label, reload }: { photo: GuestPhoto; label: string } & Reload) {
  const { base } = usePage()
  const { busy, send } = useChange(reload)
  const confirm = useConfirm()
  const address = `${base}/album/${photo.id}`
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <a href={`/album/${photo.storageKey}`} target="_blank" rel="noopener" className="relative">
        <img src={`/album/${photo.storageKey}`} alt={label} loading="lazy" className="aspect-square w-full rounded-lg object-cover" />
        {!photo.isShown && <Badge className="absolute start-2 top-2">{m.awaitingApproval}</Badge>}
      </a>
      <figcaption className="truncate text-sm">{photo.name || label}</figcaption>
      <div className="flex flex-wrap gap-1">
        <Button size="sm" variant={photo.isShown ? "outline" : "default"} disabled={busy} onClick={() => void send(address, { method: "PUT", body: { isShown: !photo.isShown } })}>
          {photo.isShown ? m.hide : m.approve}
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => confirm(deletion(label, () => send(address, { method: "DELETE", done: "ok_deleted" })))}>
          {m.delete}
        </Button>
      </div>
    </figure>
  )
}

function Photos({ photos, reload }: { photos: GuestPhoto[] } & Reload) {
  const { base } = usePage()
  const { busy, send } = useChange(reload)
  const waiting = photos.filter(({ isShown }) => !isShown).length
  return (
    <Section title={`${m.tabs.album} (${photos.length})`}>
      {photos.length === 0 ? (
        <Hint>{m.albumEmpty}</Hint>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {waiting > 0 && (
              <Button disabled={busy} onClick={() => void send(`${base}/album/shown`, { method: "PUT", body: { upTo: photos[0]?.id } })}>
                {m.approveAll} ({waiting})
              </Button>
            )}
            <Button variant="outline" render={<a href={`/api/v1${base}/album/download`} download />}>
              <DownloadIcon data-icon="inline-start" />
              {m.downloadAll}
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {photos.map((photo, index) => (
              <GuestPhotoCard key={photo.id} photo={photo} label={`${m.tabs.album} ${photos.length - index}`} reload={reload} />
            ))}
          </div>
        </>
      )}
    </Section>
  )
}

/** T-095: one album that the guests fill, and the owner looks after. */
export function AlbumTab() {
  const { data: { page, prices, bill }, base, reload: reloadPage } = usePage()
  const { data, error, reload } = useApi(`${base}/album`, albumSchema)
  const { busy, send } = useChange(async () => void (await Promise.all([reload(), reloadPage()])))
  if (!data) return <TabState error={error} onRetry={reload} />
  if (!data.hasAlbum) {
    return (
      <>
        <Section title={m.tabs.album} description={`${m.albumIntro(extraPrice(prices.album, prices.currency))} ${m.photoboxHint}`}>
          <Button className="self-start" disabled={busy} onClick={() => void send(`${base}/extras`, { method: "PUT", body: { extras: [...page.extras, "album"] } })}>
            {m.turnOnAlbum}
          </Button>
        </Section>
        {data.photos.length > 0 && <Photos photos={data.photos} reload={reload} />}
      </>
    )
  }
  return (
    <>
      {!data.isPaid && <BillNotice base={base} totalAmount={prices.album || bill.totalAmount} currency={prices.currency} text={m.albumUnpaid} />}
      {data.isPaid && page.status !== "published" && <Hint>{m.albumAfterPublish}</Hint>}
      <Photos photos={data.photos} reload={reload} />
      {data.isPaid && page.status === "published" && <QrSection url={data.url} intro={m.albumLinkIntro} name="photos" />}
    </>
  )
}
