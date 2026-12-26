import { useState } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { useConfirm } from "@/components/confirm"
import { AudioPlayer } from "@/components/audio-player"
import { ListCard, type Column } from "@/components/data-list"
import { FormDialog } from "@/components/form-dialog"
import { FileField, TextField } from "@/components/form-fields"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { TableCell, TableRow } from "@/components/ui/table"
import { apiUpload } from "@/lib/api"
import { messageText } from "@/lib/messages"
import { useApi, useChange } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { ACTIVE_FILTER, EmptyList, StaffOnly, isActiveAs } from "./admin-kit"

const trackSchema = z.object({ id: z.number(), title: z.string(), artist: z.string(), license: z.string(), storageKey: z.string(), isActive: z.boolean() })
const listSchema = z.object({ tracks: z.array(trackSchema) })
type Track = z.infer<typeof trackSchema>

const COLUMNS: Column[] = [
  { label: "Lagu", by: "title" },
  { label: "Lisensi", className: "hidden md:table-cell" },
  { label: "Dengar", className: "hidden sm:table-cell" },
  { label: "Aktif", by: "active", className: "text-end" },
]
const SORTS = { title: (track: Track) => track.title, active: (track: Track) => (track.isActive ? 0 : 1) }

function AddTrackDialog({ reload }: { reload: () => Promise<void> }) {
  const upload = async (form: HTMLFormElement) => {
    const result = await apiUpload("/admin/music", z.object({ storageKey: z.string() }), new FormData(form))
    if (!result.ok) {
      toast.error(messageText(result.code))
      return false
    }
    toast.success(messageText("ok_track_added"))
    await reload()
    return true
  }
  return (
    <FormDialog title="Tambah lagu" description="Unggah hanya lagu yang lisensinya mengizinkan Wrenletters memutarnya." submitLabel="Unggah" trigger={<Button>Tambah lagu</Button>} onSave={upload}>
      <TextField label="Judul" name="title" required maxLength={120} />
      <TextField label="Artis" name="artist" required maxLength={120} />
      <TextField label="Lisensi" name="license" required minLength={3} maxLength={300} />
      <FileField label="File MP3 (maks. 10 MB)" name="file" accept="audio/mpeg" required />
    </FormDialog>
  )
}

function ActiveSwitch({ track, reload }: { track: Track; reload: () => Promise<void> }) {
  const confirm = useConfirm()
  const { send } = useChange(reload)
  const [saving, setSaving] = useState(false)
  const save = (isActive: boolean) => send(`/admin/music/${track.id}/active`, { body: { isActive }, done: isActive ? "ok_track_on" : "ok_track_off" })
  const change = async (isActive: boolean) => {
    if (!isActive) return confirm({ title: `Nonaktifkan ${track.title}?`, description: "Lagu berhenti diputar di semua halaman yang memakainya.", action: "Nonaktifkan", onConfirm: () => save(false) })
    setSaving(true)
    await save(true)
    setSaving(false)
  }
  return <Switch aria-label={`Aktifkan ${track.title}`} checked={track.isActive} disabled={saving} onCheckedChange={(checked) => void change(checked)} />
}

function MusicLibrary() {
  const { data, error, reload } = useApi("/admin/music", listSchema)
  const list = useList(data?.tracks ?? [], {
    match: (track, query) => `${track.title} ${track.artist} ${track.license}`.toLowerCase().includes(query),
    filter: isActiveAs,
    sorts: SORTS,
  })
  return (
    <ListCard
      title="Pustaka musik"
      description="Lagu yang bisa dipilih pelanggan untuk halamannya."
      action={<AddTrackDialog reload={reload} />}
      list={list}
      searchLabel="Cari judul, artis, atau lisensi"
      filter={ACTIVE_FILTER}
      columns={COLUMNS}
      data={data}
      error={error}
      onRetry={reload}
      empty={<EmptyList text="Pustaka musik masih kosong." />}
      row={(track) => (
        <TableRow key={track.id}>
          <TableCell className="max-w-64 min-w-36 whitespace-normal [overflow-wrap:anywhere]">
            <span className="block font-medium">{track.title}</span>
            <span className="block text-muted-foreground">{track.artist}</span>
          </TableCell>
          <TableCell className="hidden max-w-64 whitespace-normal [overflow-wrap:anywhere] md:table-cell">{track.license}</TableCell>
          <TableCell className="hidden sm:table-cell">{track.isActive ? <AudioPlayer src={`/music/${track.storageKey}`} label={track.title} /> : "-"}</TableCell>
          <TableCell className="text-end">
            <ActiveSwitch track={track} reload={reload} />
          </TableCell>
        </TableRow>
      )}
    />
  )
}

export function AdminMusicScreen() {
  return (
    <StaffOnly>
      <MusicLibrary />
    </StaffOnly>
  )
}
