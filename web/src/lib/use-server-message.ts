import { useEffect } from "react"
import { useSearchParams } from "react-router"
import { toast } from "sonner"
import { messageText } from "@/lib/messages"

/** Server redirects (e.g. after email verification or a password reset) pass ?msg=…; it is shown once as a toast. */
export function useServerMessage() {
  const [params, setParams] = useSearchParams()
  const code = params.get("msg")
  useEffect(() => {
    if (!code) return
    if (code.startsWith("ok_")) toast.success(messageText(code))
    else toast.error(messageText(code))
    setParams({}, { replace: true })
  }, [code, setParams])
}
