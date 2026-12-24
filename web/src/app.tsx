import { StrictMode } from "react"
import { ThemeProvider } from "next-themes"
import { createBrowserRouter, Navigate, RouterProvider } from "react-router"
import { textDirection } from "@i18n/locales"
import { locale } from "@/lib/i18n"
import { DashboardLayout } from "@/app/dashboard-layout"
import { AuthLayout } from "@/app/auth-layout"
import { LoginForm } from "@/components/login-form"
import { ScreenError } from "@/components/screen-error"
import { SignupForm } from "@/components/signup-form"
import { DirectionProvider } from "@/components/ui/direction"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AccountScreen } from "@/screens/account-screen"
import { PageLayout } from "@/screens/page/page-layout"
import { PagesScreen } from "@/screens/pages-screen"

const router = createBrowserRouter(
  [
    { path: "login", element: <AuthLayout><LoginForm /></AuthLayout> },
    { path: "register", element: <AuthLayout><SignupForm /></AuthLayout> },
    {
      element: <DashboardLayout />,
      errorElement: <ScreenError />,
      HydrateFallback: () => null,
      children: [
        { index: true, element: <PagesScreen /> },
        { path: "account", element: <AccountScreen /> },
        {
          path: "pages/:id",
          element: <PageLayout />,
          children: [
            { index: true, lazy: async () => ({ Component: (await import("@/screens/page/content-tab")).ContentTab }) },
            { path: "recipients", lazy: async () => ({ Component: (await import("@/screens/page/recipients-tab")).RecipientsTab }) },
            { path: "responses", lazy: async () => ({ Component: (await import("@/screens/page/responses-tab")).ResponsesTab }) },
            { path: "checkin", lazy: async () => ({ Component: (await import("@/screens/page/checkin-tab")).CheckinTab }) },
            { path: "plan", lazy: async () => ({ Component: (await import("@/screens/page/plan-tab")).PlanTab }) },
          ],
        },
        { path: "admin", lazy: async () => ({ Component: (await import("@/screens/admin-screen")).AdminScreen }) },
        { path: "admin/pages", lazy: async () => ({ Component: (await import("@/screens/admin/admin-pages-screen")).AdminPagesScreen }) },
        { path: "admin/users", lazy: async () => ({ Component: (await import("@/screens/admin/admin-users-screen")).AdminUsersScreen }) },
        { path: "admin/orders", lazy: async () => ({ Component: (await import("@/screens/admin/admin-orders-screen")).AdminOrdersScreen }) },
        { path: "admin/plans", lazy: async () => ({ Component: (await import("@/screens/admin/admin-plans-screen")).AdminPlansScreen }) },
        { path: "admin/templates", lazy: async () => ({ Component: (await import("@/screens/admin/admin-templates-screen")).AdminTemplatesScreen }) },
        { path: "admin/music", lazy: async () => ({ Component: (await import("@/screens/admin/admin-music-screen")).AdminMusicScreen }) },
        { path: "admin/audit", lazy: async () => ({ Component: (await import("@/screens/admin/admin-audit-screen")).AdminAuditScreen }) },
      ],
    },
    { path: "*", element: <Navigate to="/" replace /> },
  ],
  { basename: "/app" },
)

export function App() {
  return (
    <StrictMode>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <DirectionProvider direction={textDirection(locale)}>
          <TooltipProvider>
            <RouterProvider router={router} />
            <Toaster richColors position="top-center" />
          </TooltipProvider>
        </DirectionProvider>
      </ThemeProvider>
    </StrictMode>
  )
}
