import { useEffect, useState } from "react"
import { Outlet, useLocation, useOutletContext } from "react-router"
import { crumbsFor } from "@/app/nav"
import { SessionProvider } from "@/app/session"
import { AppSidebar } from "@/components/app-sidebar"
import { ConfirmProvider } from "@/components/confirm"
import { CardsSkeleton } from "@/components/loading"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { useScreenPath } from "@/lib/use-screen-path"
import { useServerMessage } from "@/lib/use-server-message"

type LayoutContext = { setPageTitle: (title: string | null) => void }

/** Shows an open page's own title in the header for as long as its screen is up. */
export function usePageTitle(title: string | null) {
  const { setPageTitle } = useOutletContext<LayoutContext>()
  useEffect(() => {
    setPageTitle(title)
    return () => setPageTitle(null)
  }, [title, setPageTitle])
}

const pageRoot = (pathname: string) => /^\/pages\/\d+/.exec(pathname)?.[0] ?? pathname

export function DashboardLayout() {
  const { pathname, loading } = useScreenPath()
  // Switching tabs inside one page is handled by that page, which keeps its header.
  const sameScreen = pageRoot(useLocation().pathname) === pageRoot(pathname)
  const [pageTitle, setPageTitle] = useState<string | null>(null)
  useServerMessage()
  return (
    <SessionProvider>
      <ConfirmProvider>
        <SidebarProvider>
          <AppSidebar />
          <SidebarInset className="min-w-0">
            <SiteHeader crumbs={crumbsFor(pathname, pageTitle)} />
            <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 lg:p-6">
              {loading && !sameScreen ? <CardsSkeleton /> : <Outlet context={{ setPageTitle } satisfies LayoutContext} />}
            </main>
          </SidebarInset>
        </SidebarProvider>
      </ConfirmProvider>
    </SessionProvider>
  )
}
