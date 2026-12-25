import { DownloadIcon, UploadIcon } from "lucide-react"
import { useRef, useState, type ChangeEvent } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { m, messageText } from "@/lib/i18n"

const HEADERS = [m.name, m.whatsappNumber] as const
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

async function downloadTemplate() {
  const { guestTemplate } = await import("../../../../src/domain/guest-sheet")
  const url = URL.createObjectURL(new Blob([guestTemplate(HEADERS)], { type: XLSX }))
  const link = document.createElement("a")
  link.href = url
  link.download = "wrenletters-guests.xlsx"
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Reads a guest list in the browser and hands over its lines, for the owner to look over before adding them. */
export function GuestFile({ onLines }: { onLines: (lines: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const read = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    setBusy(true)
    try {
      const { MAX_SHEET_BYTES, readGuestSheet } = await import("../../../../src/domain/guest-sheet")
      if (file.size > MAX_SHEET_BYTES) return void toast.error(messageText("guest_file_unreadable"))
      const lines = readGuestSheet(new Uint8Array(await file.arrayBuffer()), HEADERS)
      if (lines.length === 0) return void toast.error(messageText("import_empty"))
      onLines(lines)
    } catch {
      toast.error(messageText("guest_file_unreadable"))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Field>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => void downloadTemplate()}>
          <DownloadIcon data-icon="inline-start" />
          {m.guestTemplate}
        </Button>
        <Input ref={input} type="file" accept={`.xlsx,.csv,.txt,text/csv,${XLSX}`} aria-label={m.guestFile} className="hidden" onChange={(event) => void read(event)} />
        <Button type="button" size="sm" disabled={busy} onClick={() => input.current?.click()}>
          <UploadIcon data-icon="inline-start" />
          {busy ? m.processing : m.guestFile}
        </Button>
      </div>
      <FieldDescription>{m.guestFileHint}</FieldDescription>
    </Field>
  )
}
