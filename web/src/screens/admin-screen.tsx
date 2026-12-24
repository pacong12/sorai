import { isStaff } from "@domain/platform-roles"
import { useEffect, useState } from "react"
import { Navigate } from "react-router"
import { toast } from "sonner"
import { z } from "zod"
import { useSessionUser } from "@/app/session"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { messageText } from "@/lib/messages"

const overviewSchema = z.object({ users: z.number(), publishedPages: z.number(), draftPages: z.number(), recipients: z.number(), rsvps: z.number() })
type Overview = z.infer<typeof overviewSchema>

const STATS: { key: keyof Overview; label: string }[] = [
  { key: "users", label: "Pengguna" },
  { key: "publishedPages", label: "Halaman terbit" },
  { key: "draftPages", label: "Halaman draf" },
  { key: "recipients", label: "Penerima" },
  { key: "rsvps", label: "RSVP" },
]

/** Stat cards follow the shadcn dashboard-01 "section cards" block. */
export function AdminScreen() {
  const user = useSessionUser()
  const [overview, setOverview] = useState<Overview | null>(null)
  const staff = isStaff(user.platformRole)
  useEffect(() => {
    if (!staff) return
    void api("/admin/overview", overviewSchema).then((result) => {
      if (result.ok) setOverview(result.data)
      else toast.error(messageText(result.code))
    })
  }, [staff])
  if (!staff) return <Navigate to="/" replace />
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-4">
      {STATS.map((stat) => (
        <Card key={stat.key} className="bg-linear-to-t from-primary/5 to-card shadow-xs">
          <CardHeader>
            <CardDescription>{stat.label}</CardDescription>
            <CardTitle className="text-3xl font-semibold tabular-nums">{overview ? overview[stat.key].toLocaleString("id-ID") : "–"}</CardTitle>
          </CardHeader>
        </Card>
      ))}
    </div>
  )
}
