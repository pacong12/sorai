import { formatMoney } from "@domain/money"
import type { Currency } from "@domain/regions"
import type { BillItem } from "@domain/billing"
import { isStaff } from "@domain/platform-roles"
import type { ReactNode } from "react"
import { Navigate } from "react-router"
import { useSessionUser } from "@/app/session"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"

/** Non-staff never see admin screens; the API also answers them with 404. */
export function StaffOnly({ children }: { children: ReactNode }) {
  const user = useSessionUser()
  return isStaff(user.platformRole) ? children : <Navigate to="/" replace />
}

/** The admin screens stay in Indonesian; customers read these names in their own language. */
export const BILL_ITEM_LABEL: Record<BillItem | "minimum" | "discount" | "credit", string> = { discount: "Diskon", credit: "Sudah dibayar sebelumnya", bundle: "Paket Lengkap", unbranded: "Kartu tanpa nama Wrenletters", minimum: "Tambahan minimum", invitation: "Undangan", card: "Kartu ucapan", photo: "Foto", video: "Unggah video", music: "Musik", theme: "Tema premium", theme3d: "Tambahan tema 3D", recipients: "Lebih dari 300 penerima", checkin: "Check-in tamu", album: "Album foto tamu", domain: "Domain sendiri" }

export function EmptyList({ text }: { text: string }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{text}</EmptyTitle>
      </EmptyHeader>
    </Empty>
  )
}

/** Orders and the audit log arrive as the newest rows only (LIST_LIMIT in admin.repository.ts). */
export const NEWEST_ONLY = "Menampilkan paling banyak 500 yang terbaru."

export const ACTIVE_FILTER = { label: "Status", options: [["active", "Aktif"], ["inactive", "Nonaktif"]] } as const
export const isActiveAs = (row: { isActive: boolean }, value: string) => row.isActive === (value === "active")

export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return <Badge variant={isActive ? "default" : "outline"}>{isActive ? "Aktif" : "Nonaktif"}</Badge>
}

/** Opens a catalog row: to edit for a super admin, to read for support. */
export function CatalogButton({ name, onClick }: { name: string; onClick: () => void }) {
  const label = useIsSuperAdmin() ? "Ubah" : "Lihat"
  return (
    <Button size="sm" variant="outline" aria-label={`${label} ${name}`} onClick={onClick}>
      {label}
    </Button>
  )
}

export const formatDate = (iso: string | number) =>
  new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso))

export const formatPrice = (amount: number, currency: Currency) => formatMoney(amount, currency, "id-ID")

/** Only a super admin changes roles and the catalog; support admins can look. The API enforces both. */
export function useIsSuperAdmin() {
  return useSessionUser().platformRole === "super_admin"
}

/** One number at the top of a report; empty until it arrives. */
export function Figure({ label, value, note }: { label: string; value: string | undefined; note: string }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-xl font-semibold sm:text-2xl tabular-nums">{value ?? <Skeleton className="h-8 w-24" />}</CardTitle>
      </CardHeader>
      <CardContent className="mt-auto text-sm text-muted-foreground">{note}</CardContent>
    </Card>
  )
}

export const FIGURES_GRID = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-4"
export const REPORT_GRID = "grid gap-4 lg:grid-cols-2"
