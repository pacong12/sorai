import { useEffect } from "react"
import { useSearchParams } from "react-router"
import { toast } from "sonner"
import { messageText } from "@/lib/messages"

// Better Auth reports OAuth failures as ?error=<code>; only this one gets its own text.
const OAUTH_ERRORS_WITH_TEXT = new Set(["account_not_linked"])

function oauthErrorCode(error: string | null): string | null {
  if (!error) return null
  return OAUTH_ERRORS_WITH_TEXT.has(error) ? error : "social_failed"
}

/** Server redirects pass ?msg=… (or ?error=… from OAuth); it is shown once as a toast. */
export function useServerMessage() {
  const [params, setParams] = useSearchParams()
  const code = params.get("msg") ?? oauthErrorCode(params.get("error"))
  useEffect(() => {
    if (!code) return
    if (code.startsWith("ok_")) toast.success(messageText(code))
    else toast.error(messageText(code))
    setParams({}, { replace: true })
  }, [code, setParams])
}
