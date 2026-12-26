import { PauseIcon, PlayIcon } from "lucide-react"
import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { m } from "@/lib/i18n"

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`

export function AudioPlayer({ src, label }: { src: string; label: string }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [state, setState] = useState({ isPlaying: false, at: 0, length: 0 })
  const read = () => {
    const { current } = audio
    if (current) setState({ isPlaying: !current.paused, at: current.currentTime, length: Number.isFinite(current.duration) ? current.duration : 0 })
  }
  const toggle = () => {
    const { current } = audio
    if (!current) return
    if (!current.paused) return current.pause()
    // One voice or song at a time.
    for (const other of document.querySelectorAll("audio")) if (other !== current) other.pause()
    current.play().catch(read)
  }
  const seek = (value: number | readonly number[]) => {
    if (audio.current) audio.current.currentTime = typeof value === "number" ? value : (value[0] ?? 0)
  }
  return (
    <div role="group" aria-label={label} className="flex w-full max-w-sm min-w-40 items-center gap-3">
      <audio ref={audio} src={src} preload="none" onPlay={read} onPause={read} onEnded={read} onTimeUpdate={read} onLoadedMetadata={read} />
      <Button type="button" size="icon-sm" variant="outline" aria-label={state.isPlaying ? m.pause : m.play} onClick={toggle}>
        {state.isPlaying ? <PauseIcon /> : <PlayIcon />}
      </Button>
      <Slider aria-label={label} value={[state.at]} max={state.length || 1} step={0.1} disabled={state.length === 0} onValueChange={seek} className="min-w-0 flex-1" />
      <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{clock(state.at || (state.isPlaying ? 0 : state.length))}</span>
    </div>
  )
}
