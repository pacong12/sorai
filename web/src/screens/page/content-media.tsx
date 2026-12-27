import { GalleryLayoutChoices } from "./gallery-layout-choices"
import { lazy, Suspense, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { INCLUDED_PHOTOS, MAX_PHOTOS } from "@domain/billing"
import { MAX_IMAGE_BYTES } from "@domain/image-sniff"
import { contentOf, partBeforeGallery } from "@domain/occasion-content"
import { formValues, SelectField, type Option } from "@/components/form-fields"
import { deletion, useConfirm } from "@/components/confirm"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { apiUpload } from "@/lib/api"
import { formatPrice, m, messageText, site } from "@/lib/i18n"
import { isHeicFile, readHeic } from "@/lib/read-heic"
import { useChange } from "@/lib/use-api"
import { useStepForm } from "@/lib/use-step-save"
import { Hint, Section, usePage, type PageData } from "./page-kit"

type Photo = PageData["photos"][number]
type Slot = { kind: Photo["kind"]; personId?: number }

const CropDialog = lazy(() => import("@/components/crop-dialog"))

/** Picking a file opens it to be framed, then uploads it; the server checks type and size again. */
function UploadButton({ slot, label }: { slot: Slot; label: string }) {
  const { reload, base } = usePage()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [picked, setPicked] = useState<File | null>(null)
  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (!isHeicFile(file)) return setPicked(file)
    setBusy(true)
    const photo = await readHeic(file).catch(() => null)
    setBusy(false)
    if (photo) setPicked(photo)
    else toast.error(messageText("photo_type"))
  }
  const upload = async (file: File) => {
    setPicked(null)
    if (file.size > MAX_IMAGE_BYTES) return void toast.error(messageText("photo_too_large"))
    const form = new FormData()
    form.set("kind", slot.kind)
    if (slot.personId !== undefined) form.set("personId", String(slot.personId))
    form.set("file", file)
    setBusy(true)
    const result = await apiUpload(`${base}/media`, z.unknown(), form)
    if (result.ok) {
      toast.success(messageText("ok_saved"))
      await reload()
    } else toast.error(messageText(result.code))
    setBusy(false)
  }
  return (
    <>
      <Input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" aria-label={label} className="hidden" onChange={(event) => void pick(event)} />
      <Button size="sm" variant="outline" disabled={busy} className="self-start" onClick={() => input.current?.click()}>
        {busy ? m.processing : label}
      </Button>
      {picked && (
        <Suspense>
          <CropDialog file={picked} startsSquare={slot.kind === "person"} onDone={(file) => void upload(file)} onCancel={() => setPicked(null)} />
        </Suspense>
      )}
    </>
  )
}

function Thumb({ photo, label }: { photo: Photo; label: string }) {
  const { reload, base } = usePage()
  const { send } = useChange(reload)
  const confirm = useConfirm()
  return (
    <figure className="flex w-28 min-w-0 flex-col gap-1">
      <img src={`/media/${photo.storageKey}`} alt={label} loading="lazy" className="aspect-square w-full rounded-lg object-cover" />
      <Button size="sm" variant="ghost" onClick={() => confirm(deletion(label, () => send(`${base}/media/${photo.id}`, { method: "DELETE", done: "ok_deleted" })))}>
        {m.delete}
      </Button>
    </figure>
  )
}

function PhotoSlot({ title, photo, slot, canAdd }: { title: string; photo: Photo | undefined; slot: Slot; canAdd: boolean }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-2">
      {photo && <Thumb photo={photo} label={title} />}
      {(photo || canAdd) && <UploadButton slot={slot} label={photo ? m.replacePhoto : m.addPhoto} />}
    </div>
  )
}

/** The heading, where the photos go, and what they cost. */
function PhotoSection({ title, position, children }: { title: string; position?: string; children: ReactNode }) {
  const { photos, prices } = usePage().data
  return (
    <Section title={title} description={`${position ? `${position} ` : ""}${m.photosNow(photos.length, prices.photo === 0 ? site.free : formatPrice(prices.photo, prices.currency))}${prices.photo === 0 ? "" : ` ${site.photosIncluded(INCLUDED_PHOTOS)}.`}`}>
      {children}
    </Section>
  )
}

const canAddPhoto = ({ photos }: PageData) => photos.length < MAX_PHOTOS

export function CoverPhotoSection() {
  const { data } = usePage()
  const photo = data.photos.find(({ kind }) => kind === "cover")
  return (
    <PhotoSection title={m.coverPhoto} position={contentOf(data.page.occasion).cover.place === "above" ? m.coverAbove : m.coverBelow}>
      <PhotoSlot title={m.coverPhoto} photo={photo} slot={{ kind: "cover" }} canAdd={canAddPhoto(data)} />
    </PhotoSection>
  )
}

/** A person's photo, on that person's row. Occasions that show no people's photos only keep the ones already there. */
export function PersonPhoto({ person }: { person: PageData["content"]["people"][number] }) {
  const { data } = usePage()
  const photo = data.photos.find(({ personId }) => personId === person.id)
  const isAsked = contentOf(data.page.occasion).peoplePhotos !== "none"
  if (!photo && !(isAsked && canAddPhoto(data))) return null
  return <PhotoSlot title={person.fullName} photo={photo} slot={{ kind: "person", personId: person.id }} canAdd={isAsked && canAddPhoto(data)} />
}

const partName = () => ({ people: m.peopleTitle, events: m.eventsTitle, stories: m.storiesTitle })

/** A single photo has nothing to arrange. */
const MIN_TO_ARRANGE = 2

export function GallerySection() {
  const { data } = usePage()
  const before = partBeforeGallery(data.page.occasion)
  const gallery = data.photos.filter(({ kind }) => kind === "gallery")
  return (
    <PhotoSection title={m.gallery} position={before ? m.galleryAfter(partName()[before]) : undefined}>
      {gallery.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {gallery.map((photo, index) => (
            <Thumb key={photo.id} photo={photo} label={`${m.gallery} ${index + 1}`} />
          ))}
        </div>
      )}
      {canAddPhoto(data) && <UploadButton slot={{ kind: "gallery" }} label={m.addPhoto} />}
      {gallery.length >= MIN_TO_ARRANGE && <GalleryLayoutChoices />}
    </PhotoSection>
  )
}

/** F-23: background music from the licensed library. */
export function MusicSection() {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  const form = useRef<HTMLFormElement>(null)
  const save = (element: HTMLFormElement) => {
    const { trackId } = formValues(element)
    return send(`${base}/music`, { method: "PUT", body: { trackId: trackId ? Number(trackId) : null } })
  }
  const inSteps = useStepForm(form, save)
  const options: Option[] = [["", m.noMusic], ...data.tracks.map((track): Option => [String(track.id), `${track.title} · ${track.artist}`])]
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void save(event.currentTarget)
  }
  return (
    <Section title={m.musicTitle} description={data.prices.music > 0 && m.musicPrice(formatPrice(data.prices.music, data.prices.currency))}>
      {data.tracks.length === 0 ? (
        <Hint>{m.musicEmpty}</Hint>
      ) : (
        <form ref={form} onSubmit={submit} className="flex flex-col gap-4">
          <SelectField label={m.song} name="trackId" options={options} defaultValue={String(data.musicTrackId ?? "")} />
          {!inSteps && (
            <Button type="submit" disabled={busy} className="self-start">
              {m.save}
            </Button>
          )}
        </form>
      )}
    </Section>
  )
}
