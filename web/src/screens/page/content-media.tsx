import { useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { Link } from "react-router"
import { toast } from "sonner"
import { z } from "zod"
import { MAX_IMAGE_BYTES } from "@domain/image-sniff"
import { formValues, SelectField, type Option } from "@/components/form-fields"
import { Button } from "@/components/ui/button"
import { apiUpload } from "@/lib/api"
import { m, messageText } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { ConfirmDelete, Hint, Section, usePage, type PageData } from "./page-kit"

type Photo = PageData["photos"][number]
type Slot = { kind: Photo["kind"]; personId?: number }

/** Picking a file uploads it straight away; the server checks type, size and the plan's photo count again. */
function UploadButton({ slot, label }: { slot: Slot; label: string }) {
  const { reload, base } = usePage()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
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
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => void upload(event)} />
      <Button size="sm" variant="outline" disabled={busy} className="self-start" onClick={() => input.current?.click()}>
        {busy ? m.processing : label}
      </Button>
    </>
  )
}

function Thumb({ photo, label }: { photo: Photo; label: string }) {
  const { reload, base } = usePage()
  const { send } = useChange(reload)
  return (
    <figure className="flex w-28 min-w-0 flex-col gap-1">
      <img src={`/media/${photo.storageKey}`} alt={label} loading="lazy" className="aspect-square w-full rounded-lg object-cover" />
      <ConfirmDelete name={label} trigger={<Button size="sm" variant="ghost">{m.delete}</Button>} onConfirm={() => send(`${base}/media/${photo.id}`, { method: "DELETE", done: "ok_deleted" })} />
    </figure>
  )
}

function SingleSlot({ title, photo, slot, canAdd }: { title: string; photo: Photo | undefined; slot: Slot; canAdd: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h3 className="font-medium [overflow-wrap:anywhere]">{title}</h3>
      {photo && <Thumb photo={photo} label={title} />}
      {(photo || canAdd) && <UploadButton slot={slot} label={photo ? m.replacePhoto : m.addPhoto} />}
    </div>
  )
}

/** F-22: cover, one photo per person and a gallery, within the plan's photo count. */
export function PhotosSection() {
  const { data, base } = usePage()
  const { photos, allowance, content, page } = data
  if (allowance.max === 0) {
    return (
      <Section title={m.photosTitle} description={m.photosNotInPlan}>
        <PlansLink base={base} />
      </Section>
    )
  }
  const canAdd = allowance.used < allowance.max
  const gallery = photos.filter((photo) => photo.kind === "gallery")
  const isCard = page.kind === "card"
  return (
    <Section title={m.photosTitle} description={m.photosUsed(allowance.used, allowance.max)}>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-6">
        <SingleSlot title={m.cover} photo={photos.find((photo) => photo.kind === "cover")} slot={{ kind: "cover" }} canAdd={canAdd} />
        {!isCard &&
          content.people.map((person) => (
            <SingleSlot
              key={person.id}
              title={person.fullName}
              photo={photos.find((photo) => photo.personId === person.id)}
              slot={{ kind: "person", personId: person.id }}
              canAdd={canAdd}
            />
          ))}
      </div>
      {!isCard && (gallery.length > 0 || canAdd) && (
        <div className="flex flex-col gap-2">
          <h3 className="font-medium">{m.gallery}</h3>
          {gallery.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {gallery.map((photo, index) => (
                <Thumb key={photo.id} photo={photo} label={`${m.gallery} ${index + 1}`} />
              ))}
            </div>
          )}
          {canAdd && <UploadButton slot={{ kind: "gallery" }} label={m.addPhoto} />}
        </div>
      )}
    </Section>
  )
}

function PlansLink({ base }: { base: string }) {
  return (
    <Button size="sm" variant="outline" className="self-start" render={<Link to={`${base}/plan`} />}>
      {m.seePlans}
    </Button>
  )
}

/** F-23: background music from the licensed library. */
export function MusicSection() {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  if (!data.allowance.hasMusic) {
    return (
      <Section title={m.musicTitle} description={m.musicNotInPlan}>
        <PlansLink base={base} />
      </Section>
    )
  }
  const options: Option[] = [["", m.noMusic], ...data.tracks.map((track): Option => [String(track.id), `${track.title} · ${track.artist}`])]
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { trackId } = formValues(event.currentTarget)
    void send(`${base}/music`, { method: "PUT", body: { trackId: trackId ? Number(trackId) : null } })
  }
  return (
    <Section title={m.musicTitle}>
      {data.tracks.length === 0 ? (
        <Hint>{m.musicEmpty}</Hint>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <SelectField label={m.song} name="trackId" options={options} defaultValue={String(data.musicTrackId ?? "")} />
          <Button type="submit" disabled={busy} className="self-start">
            {m.save}
          </Button>
        </form>
      )}
    </Section>
  )
}
