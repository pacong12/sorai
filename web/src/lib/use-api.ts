import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { api } from "@/lib/api"
import { messageText } from "@/lib/i18n"

/** Loads one resource; `reload` fetches it again after a change. */
export function useApi<S extends z.ZodType>(path: string, schema: S) {
  const [data, setData] = useState<z.infer<S> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const reload = useCallback(async () => {
    const result = await api(path, schema)
    if (result.ok) {
      setData(result.data)
      setError(null)
    } else setError(result.code)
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
