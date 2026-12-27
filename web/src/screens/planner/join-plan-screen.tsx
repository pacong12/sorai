import { UsersIcon } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { z } from "zod"
import { usePageTitle } from "@/app/dashboard-layout"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { api } from "@/lib/api"
import { m, messageText } from "@/lib/i18n"
import { useApi } from "@/lib/use-api"
import { fill, p } from "./planner-kit"

const joinSchema = z.object({ title: z.string(), invitedBy: z.string() })

/** Where the link of the owner leads, once signed in. */
export function JoinPlanScreen() {
  const { token = "" } = useParams()
  const path = `/planners/join/${token}`
  const { data, error, reload } = useApi(path, joinSchema)
  usePageTitle(data?.title ?? null)
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const accept = async () => {
    setBusy(true)
    const result = await api(path, z.object({ id: z.number() }), { method: "POST" })
    setBusy(false)
    if (result.ok) navigate(`/planner/${result.data.id}`, { replace: true })
    else toast.error(messageText(result.code))
  }
  if (!data && error && error !== "invite_invalid" && error !== "not_found") return <LoadError error={error} onRetry={reload} />
  if (!data && !error) return <CardsSkeleton count={1} />
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UsersIcon />
        </EmptyMedia>
        <EmptyTitle className="[overflow-wrap:anywhere]">{data ? fill(p.joinTitle, "", data.title) : m.joinInvalid}</EmptyTitle>
        {data && <EmptyDescription>{fill(p.joinIntro, data.invitedBy)}</EmptyDescription>}
      </EmptyHeader>
      <EmptyContent>{data ? <Button size="lg" disabled={busy} onClick={() => void accept()}>{p.join}</Button> : <Button render={<Link to="/planner" />}>{p.planner}</Button>}</EmptyContent>
    </Empty>
  )
}
