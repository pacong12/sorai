import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { createBrowserRouter, RouterProvider } from "react-router"
import { DashboardLayout } from "@/app/dashboard-layout"
import { SessionProvider } from "@/app/session"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AccountScreen } from "@/screens/account-screen"
import { AdminScreen } from "@/screens/admin-screen"
import { PagesScreen } from "@/screens/pages-screen"
import "./index.css"

const router = createBrowserRouter(
  [
    {
      element: <DashboardLayout />,
      children: [
        { index: true, element: <PagesScreen /> },
        { path: "account", element: <AccountScreen /> },
        { path: "admin", element: <AdminScreen /> },
      ],
    },
  ],
  { basename: "/app" },
)

const root = document.getElementById("root")
if (!root) throw new Error("missing #root")
createRoot(root).render(
  <StrictMode>
    <TooltipProvider>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
      <Toaster richColors position="top-center" />
    </TooltipProvider>
  </StrictMode>,
)
