import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api, apiUpload } from "@/lib/api"
import { messageText } from "@/lib/messages"
import { EmptyRows, StaffOnly, useAdminData } from "./admin-kit"

const trackSchema = z.object({ id: z.number(), title: z.string(), artist: z.string(), license: z.string(), storageKey: z.string(), isActive: z.boolean() })
const listSchema = z.object({ tracks: z.array(trackSchema) })

function UploadCard({ onDone }: { onDone: () => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const [saving, setSaving] = useState(false)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    const result = await apiUpload("/admin/music", z.object({ storageKey: z.string() }), new FormData(event.currentTarget))
    setSaving(false)
    if (!result.ok) return toast.error(messageText(result.code))
    toast.success(messageText("ok_saved"))
    formRef.current?.reset()
    onDone()
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tambah lagu</CardTitle>
      </CardHeader>
      <CardContent>
        <form ref={formRef} onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="title">Judul</FieldLabel>
              <Input id="title" name="title" required maxLength={120} />
            </Field>
            <Field>
              <FieldLabel htmlFor="artist">Artis</FieldLabel>
              <Input id="artist" name="artist" required maxLength={120} />
            </Field>
            <Field>
              <FieldLabel htmlFor="license">Lisensi</FieldLabel>
              <Input id="license" name="license" required minLength={3} maxLength={300} />
            </Field>
            <Field>
              <FieldLabel htmlFor="file">File MP3</FieldLabel>
              <Input id="file" name="file" type="file" accept="audio/mpeg" required />
            </Field>
          </FieldGroup>
          <Button type="submit" disabled={saving} className="self-start">
            Unggah
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function MusicLibrary() {
  const { data, reload } = useAdminData("/admin/music", listSchema)
  const toggle = async (id: number, isActive: boolean) => {
    const result = await api(`/admin/music/${id}/active`, z.object({ isActive: z.boolean() }), { method: "POST", body: { isActive } })
    if (!result.ok) toast.error(messageText(result.code))
    void reload()
  }
  return (
    <div className="flex flex-col gap-6">
      <UploadCard onDone={() => void reload()} />
      {data && data.tracks.length === 0 ? (
        <EmptyRows text="Pustaka musik masih kosong." />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lagu</TableHead>
                <TableHead>Lisensi</TableHead>
                <TableHead>Dengar</TableHead>
                <TableHead>Aktif</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.tracks ?? []).map((track) => (
                <TableRow key={track.id}>
                  <TableCell className="max-w-64">
                    <div className="truncate font-medium">{track.title}</div>
                    <div className="truncate text-sm text-muted-foreground">{track.artist}</div>
                  </TableCell>
                  <TableCell className="max-w-64 text-sm [overflow-wrap:anywhere] whitespace-normal">{track.license}</TableCell>
                  <TableCell>{track.isActive ? <audio controls preload="none" src={`/music/${track.storageKey}`} className="h-8 max-w-48" /> : "-"}</TableCell>
                  <TableCell>
                    <Switch aria-label={`Aktifkan ${track.title}`} checked={track.isActive} onCheckedChange={(checked) => void toggle(track.id, checked)} />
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

export function AdminMusicScreen() {
  return (
    <StaffOnly>
      <MusicLibrary />
    </StaffOnly>
  )
}
