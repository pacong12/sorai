import { useCallback, useEffect, useRef, useState } from "react"
import { z } from "zod"
import { type CardDesign, cardSchema } from "@domain/design/model"
import { api } from "@/lib/api"

const PAUSE_MS = 1000
export type SaveState = "saved" | "unsaved" | "saving" | "failed" | "conflict"

/** Saves a draft by itself after a pause. A card that is already out only changes when its owner says so. */
export function useDesignSave(base: string, { design, revision, lockVersion, isLive }: { design: CardDesign; revision: number; lockVersion: number; isLive: boolean }) {
  const [state, setState] = useState<SaveState>("saved")
  const lock = useRef(lockVersion)
  const latest = useRef({ design, revision })
  const savedRevision = useRef(0)
  const running = useRef<Promise<boolean> | null>(null)
  useEffect(() => {
    latest.current = { design, revision }
  })

  /** Resolves to whether everything is saved. One at a time, so each carries the version the one before it made. */
  const save = useCallback(async (): Promise<boolean> => {
    if (running.current) await running.current
    const now = latest.current
    if (now.revision === savedRevision.current) return true
    const run = async () => {
      setState("saving")
      // The schema rounds the numbers a drag leaves behind.
      const body = { lockVersion: lock.current, design: cardSchema.parse(now.design) }
      const result = await api(`${base}/design`, z.object({ lockVersion: z.number() }), { method: "PUT", body })
      if (!result.ok) {
        setState(result.code === "conflict" ? "conflict" : "failed")
        return false
      }
      lock.current = result.data.lockVersion
      savedRevision.current = now.revision
      setState(latest.current.revision === now.revision ? "saved" : "unsaved")
      return true
    }
    running.current = run()
    const done = await running.current
    running.current = null
    return done && latest.current.revision !== now.revision ? save() : done
  }, [base])

  useEffect(() => {
    if (revision === savedRevision.current) return
    setState((current) => (current === "conflict" ? current : "unsaved"))
    if (isLive) return
    const timer = setTimeout(() => void save(), PAUSE_MS)
    return () => clearTimeout(timer)
  }, [revision, isLive, save])

  const isPending = state !== "saved"
  useEffect(() => {
    if (!isPending) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [isPending])
  return { state, save }
}
