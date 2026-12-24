import { FileCheckIcon, FilePenIcon, MailCheckIcon, SendIcon, UsersIcon, type LucideIcon } from "lucide-react"
import { Link } from "react-router"
import { z } from "zod"
import { LoadError } from "@/components/loading"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useApi } from "@/lib/use-api"
import { StaffOnly } from "./admin/admin-kit"

const overviewSchema = z.object({ users: z.number(), publishedPages: z.number(), draftPages: z.number(), recipients: z.number(), rsvps: z.number() })
type OverviewData = z.infer<typeof overviewSchema>
type Stat = { key: keyof OverviewData; label: string; icon: LucideIcon; note: string; to?: string }

const STATS: Stat[] = [
  { key: "users", label: "Pengguna", icon: UsersIcon, note: "Akun pelanggan dan admin", to: "/admin/users" },
  { key: "publishedPages", label: "Halaman terbit", icon: FileCheckIcon, note: "Bisa dibuka tamu", to: "/admin/pages" },
  { key: "draftPages", label: "Halaman draf", icon: FilePenIcon, note: "Belum diterbitkan", to: "/admin/pages" },
  { key: "recipients", label: "Penerima", icon: SendIcon, note: "Tamu dengan link pribadi" },
  { key: "rsvps", label: "RSVP", icon: MailCheckIcon, note: "Jawaban kehadiran masuk" },
]

function StatCard({ stat, value }: { stat: Stat; value: number | undefined }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{stat.label}</CardDescription>
        <CardTitle className="text-3xl font-semibold tabular-nums">{value === undefined ? <Skeleton className="h-9 w-16" /> : value.toLocaleString("id-ID")}</CardTitle>
        <CardAction>
          <stat.icon aria-hidden="true" className="size-5 text-muted-foreground" />
        </CardAction>
      </CardHeader>
      <CardContent className="mt-auto flex min-h-8 flex-wrap items-center justify-between gap-2 text-muted-foreground">
        {stat.note}
        {stat.to && (
          <Button size="sm" variant="link" className="px-0" aria-label={`Lihat ${stat.label}`} render={<Link to={stat.to} />}>
            Lihat
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

function Overview() {
  const { data, error, reload } = useApi("/admin/overview", overviewSchema)
  if (!data && error) return <LoadError error={error} onRetry={reload} />
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-4">
      {STATS.map((stat) => (
        <StatCard key={stat.key} stat={stat} value={data?.[stat.key]} />
      ))}
    </div>
  )
}

export function AdminScreen() {
  return (
    <StaffOnly>
      <Overview />
    </StaffOnly>
  )
}
