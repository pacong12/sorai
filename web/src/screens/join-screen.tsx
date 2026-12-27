import { UsersIcon } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { z } from "zod"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { api } from "@/lib/api"
import { m, messageText, occasionName } from "@/lib/i18n"
import { useApi } from "@/lib/use-api"

const inviteSchema = z.object({ invitedBy: z.string(), title: z.string(), occasion: z.string() })

/** T-114: where the link in the invitation email leads, once signed in. */
export function JoinScreen() {
  const { token = "" } = useParams()
  const { data, error, reload } = useApi(`/invites/${token}`, inviteSchema)
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const accept = async () => {
    setBusy(true)
    const result = await api(`/invites/${token}`, z.object({ pageId: z.number() }), { method: "POST" })
    setBusy(false)
    if (!result.ok) return void toast.error(messageText(result.code))
    navigate(`/pages/${result.data.pageId}`, { replace: true })
  }
  if (!data && error && error !== "invite_invalid" && error !== "not_found") return <LoadError error={error} onRetry={reload} />
  if (!data && !error) return <CardsSkeleton count={1} />
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UsersIcon />
        </EmptyMedia>
        <EmptyTitle className="[overflow-wrap:anywhere]">{data ? m.joinTitle(data.title) : m.joinInvalid}</EmptyTitle>
        <EmptyDescription>{data ? `${m.joinIntro(data.invitedBy)} (${occasionName(data.occasion)})` : m.joinInvalidIntro}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        {data ? (
          <Button size="lg" disabled={busy} onClick={() => void accept()}>
            {busy && <Spinner data-icon="inline-start" />}
            {m.joinAccept}
          </Button>
        ) : (
          <Button render={<Link to="/" />}>{m.backToPages}</Button>
        )}
      </EmptyContent>
    </Empty>
  )
}
