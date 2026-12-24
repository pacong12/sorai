import { Badge } from "@/components/ui/badge"
import { m } from "@/lib/i18n"

const VARIANTS = { draft: "outline", published: "default", archived: "secondary", suspended: "destructive" } as const

export function PageStatusBadge({ status }: { status: keyof typeof VARIANTS }) {
  return <Badge variant={VARIANTS[status]}>{m.pageStatus[status]}</Badge>
}
