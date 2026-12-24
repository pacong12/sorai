import { Outlet, useLocation } from "react-router"
import { SessionProvider } from "@/app/session"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { m } from "@/lib/i18n"
import { useServerMessage } from "@/lib/use-server-message"

const TITLES: Record<string, string> = {
  "/": m.myPages,
  "/account": m.account,
  "/admin": "Ringkasan admin",
  "/admin/pages": "Semua halaman",
  "/admin/users": "Pengguna",
  "/admin/orders": "Pesanan",
  "/admin/plans": "Paket",
  "/admin/templates": "Template",
  "/admin/music": "Pustaka musik",
  "/admin/audit": "Audit log",
}

export function DashboardLayout() {
  const { pathname } = useLocation()
  useServerMessage()
  return (
    <SessionProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <SiteHeader title={TITLES[pathname] ?? (pathname.startsWith("/pages/") ? m.myPages : m.dashboard)} />
          <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 lg:p-6">
            <Outlet />
          </main>
        </SidebarInset>
      </SidebarProvider>
    </SessionProvider>
  )
}
