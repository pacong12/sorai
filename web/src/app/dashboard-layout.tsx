import { useEffect } from "react"
import { Outlet, useLocation, useSearchParams } from "react-router"
import { toast } from "sonner"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { messageText } from "@/lib/messages"

const TITLES: Record<string, string> = { "/": "Halaman saya", "/account": "Akun", "/admin": "Ringkasan admin" }

/** Server redirects (e.g. after email verification) pass ?msg=…; it is shown once as a toast. */
function useServerMessage() {
  const [params, setParams] = useSearchParams()
  const code = params.get("msg")
  useEffect(() => {
    if (!code) return
    if (code.startsWith("ok_")) toast.success(messageText(code))
    else toast.error(messageText(code))
    setParams({}, { replace: true })
  }, [code, setParams])
}

export function DashboardLayout() {
  const { pathname } = useLocation()
  useServerMessage()
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <SiteHeader title={TITLES[pathname] ?? "Dashboard"} />
        <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 lg:p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
