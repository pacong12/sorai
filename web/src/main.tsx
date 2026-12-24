import { StrictMode } from "react"
import { ThemeProvider } from "next-themes"
import { createRoot } from "react-dom/client"
import { createBrowserRouter, RouterProvider } from "react-router"
import { DashboardLayout } from "@/app/dashboard-layout"
import { AuthLayout } from "@/app/auth-layout"
import { LoginForm } from "@/components/login-form"
import { SignupForm } from "@/components/signup-form"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AccountScreen } from "@/screens/account-screen"
import { AdminScreen } from "@/screens/admin-screen"
import { AdminAuditScreen } from "@/screens/admin/admin-audit-screen"
import { AdminMusicScreen } from "@/screens/admin/admin-music-screen"
import { AdminOrdersScreen } from "@/screens/admin/admin-orders-screen"
import { AdminPagesScreen } from "@/screens/admin/admin-pages-screen"
import { AdminPlansScreen } from "@/screens/admin/admin-plans-screen"
import { AdminTemplatesScreen } from "@/screens/admin/admin-templates-screen"
import { AdminUsersScreen } from "@/screens/admin/admin-users-screen"
import { PagesScreen } from "@/screens/pages-screen"
import "./index.css"

const router = createBrowserRouter(
  [
    { path: "login", element: <AuthLayout><LoginForm /></AuthLayout> },
    { path: "register", element: <AuthLayout><SignupForm /></AuthLayout> },
    {
      element: <DashboardLayout />,
      children: [
        { index: true, element: <PagesScreen /> },
        { path: "account", element: <AccountScreen /> },
        { path: "admin", element: <AdminScreen /> },
        { path: "admin/pages", element: <AdminPagesScreen /> },
        { path: "admin/users", element: <AdminUsersScreen /> },
        { path: "admin/orders", element: <AdminOrdersScreen /> },
        { path: "admin/plans", element: <AdminPlansScreen /> },
        { path: "admin/templates", element: <AdminTemplatesScreen /> },
        { path: "admin/music", element: <AdminMusicScreen /> },
        { path: "admin/audit", element: <AdminAuditScreen /> },
      ],
    },
  ],
  { basename: "/app" },
)

const root = document.getElementById("root")
if (!root) throw new Error("missing #root")
createRoot(root).render(
  <StrictMode>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TooltipProvider>
        <RouterProvider router={router} />
        <Toaster richColors position="top-center" />
      </TooltipProvider>
    </ThemeProvider>
  </StrictMode>,
)
