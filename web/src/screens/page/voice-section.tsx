import { useEffect, useState } from "react"
import { MicIcon, SquareIcon } from "lucide-react"
import { toast } from "sonner"
import { z } from "zod"
import { MAX_VOICE_SECONDS } from "@domain/voice"
import { canRecord, clockText, startRecording } from "@client/recorder"
import { deletion, useConfirm } from "@/components/confirm"
import { AudioPlayer } from "@/components/audio-player"
import { Button } from "@/components/ui/button"
import { apiUpload } from "@/lib/api"
import { m, messageText } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { Hint, Section, usePage } from "./page-kit"

/** T-093: the sender of a card says it out loud. Saved as soon as the recording stops, and easily replaced. */
export function VoiceSection() {
  const { data, reload, base } = usePage()
  const { send } = useChange(reload)
  const confirm = useConfirm()
  const [stop, setStop] = useState<(() => void) | null>(null)
  const [seconds, setSeconds] = useState(0)
  const [busy, setBusy] = useState(false)
  const { voiceKey } = data
  // Leaving the screen turns the microphone off.
  useEffect(() => () => stop?.(), [stop])

  const record = async () => {
    setBusy(true)
    try {
      const recording = await startRecording(MAX_VOICE_SECONDS, setSeconds)
      setStop(() => recording.stop)
      const voice = await recording.done
      setStop(null)
      if (!voice) return
      const form = new FormData()
      form.set("file", voice)
      const saved = await apiUpload(`${base}/voice`, z.unknown(), form)
      if (saved.ok) {
        toast.success(messageText("ok_saved"))
        await reload()
      } else toast.error(messageText(saved.code))
    } catch {
      toast.error(m.micDenied)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section title={m.voiceTitle} description={m.voiceIntro}>
      {voiceKey && !stop && <AudioPlayer src={`/voice/${voiceKey}`} label={m.voiceTitle} />}
      {!canRecord() ? (
        <Hint>{m.cannotRecord}</Hint>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {stop ? (
            <Button variant="destructive" onClick={stop}>
              <SquareIcon data-icon="inline-start" />
              {m.stopRecording} <span className="tabular-nums">{clockText(seconds)}</span>
            </Button>
          ) : (
            <Button variant="outline" disabled={busy} onClick={() => void record()}>
              <MicIcon data-icon="inline-start" />
              {busy ? m.processing : voiceKey ? m.recordAgain : m.record}
            </Button>
          )}
          {voiceKey && !stop && (
            <Button variant="ghost" disabled={busy} onClick={() => confirm(deletion(m.voiceTitle, () => send(`${base}/voice`, { method: "DELETE", done: "ok_deleted" })))}>
              {m.delete}
            </Button>
          )}
        </div>
      )}
    </Section>
  )
}
