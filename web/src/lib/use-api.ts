import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { api } from "@/lib/api"
import { messageText } from "@/lib/messages"

/** Loads one resource; `reload` fetches it again after a change. A failed refresh keeps the old data and says so. */
export function useApi<S extends z.ZodType>(path: string, schema: S) {
  const [data, setData] = useState<z.infer<S> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const requests = useRef(0)
  const loaded = useRef(false)
  const reload = useCallback(async () => {
    const request = ++requests.current
    const result = await api(path, schema)
    // A slower answer to an earlier request (an older search text) must not replace a newer one.
    if (request !== requests.current) return
    if (result.ok) {
      loaded.current = true
      setData(result.data)
      setError(null)
    } else {
      setError(result.code)
      if (loaded.current) toast.error(messageText(result.code))
    }
  }, [path, schema])
  useEffect(() => {
    void reload()
  }, [reload])
  return { data, error, reload }
}

type Change = { method?: "POST" | "PUT" | "DELETE"; body?: unknown; done?: string }

/** Sends a change, tells the user how it went, then refreshes. Resolves to whether it was saved. */
export function useChange(refresh: () => Promise<void>) {
  const [busy, setBusy] = useState(false)
  const send = async (path: string, { method = "POST", body, done = "ok_saved" }: Change = {}): Promise<boolean> => {
    setBusy(true)
    const result = await api(path, z.unknown(), { method, body })
    if (result.ok) {
      toast.success(messageText(done))
      await refresh()
    } else toast.error(messageText(result.code))
    setBusy(false)
    return result.ok
  }
  return { busy, send }
}
