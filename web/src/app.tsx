import { type ComponentType, StrictMode } from "react"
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
import { isStaff } from "@domain/platform-roles"
import { ShellSkeleton } from "@/components/loading"
import { useSessionUser } from "@/app/session"
import { PagesScreen } from "@/screens/pages-screen"

/** Admin accounts start at the admin overview; everyone else at their own pages. */
function HomeScreen() {
  return isStaff(useSessionUser().platformRole) ? <Navigate to="/admin" replace /> : <PagesScreen />
}

/** A screen of the wedding planner, with its texts loaded first. */
const planner = (load: () => Promise<ComponentType>) => async () => {
  const [Component] = await Promise.all([load(), import("@/screens/planner/planner-kit").then(({ initPlannerTexts }) => initPlannerTexts())])
  return { Component }
}

const router = createBrowserRouter(
  [
    { path: "login", element: <AuthLayout><LoginForm /></AuthLayout> },
    { path: "register", element: <AuthLayout><SignupForm /></AuthLayout> },
    { path: "pages/:id/checkout", errorElement: <ScreenError />, HydrateFallback: ShellSkeleton, lazy: async () => ({ Component: (await import("@/screens/page/checkout-screen")).CheckoutScreen }) },
    {
      path: "pages/:id/design",
      errorElement: <ScreenError />,
      HydrateFallback: ShellSkeleton,
      lazy: async () => {
        const [{ DesignScreen }, { initDesignTexts }] = await Promise.all([import("@/screens/design/design-screen"), import("@/screens/design/texts")])
        await initDesignTexts()
        return { Component: DesignScreen }
      },
    },
    { path: "receipts/:publicId", errorElement: <ScreenError />, HydrateFallback: ShellSkeleton, lazy: async () => ({ Component: (await import("@/screens/page/receipt-screen")).ReceiptScreen }) },
    { path: "pages/:id/receipts/:publicId", errorElement: <ScreenError />, HydrateFallback: ShellSkeleton, lazy: async () => ({ Component: (await import("@/screens/page/receipt-screen")).ReceiptScreen }) },
    {
      element: <DashboardLayout />,
      errorElement: <ScreenError />,
      HydrateFallback: ShellSkeleton,
      children: [
        { index: true, element: <HomeScreen /> },
        { path: "account", element: <AccountScreen /> },
        { path: "join/:token", lazy: async () => ({ Component: (await import("@/screens/join-screen")).JoinScreen }) },
        { path: "designs", lazy: async () => ({ Component: (await import("@/screens/designs-screen")).DesignsScreen }) },
        { path: "planner", lazy: planner(async () => (await import("@/screens/planner/planners-screen")).PlannersScreen) },
        { path: "planner/join/:token", lazy: planner(async () => (await import("@/screens/planner/join-plan-screen")).JoinPlanScreen) },
        {
          path: "planner/:id",
          lazy: planner(async () => (await import("@/screens/planner/planner-layout")).PlannerLayout),
          children: [
            { index: true, lazy: planner(async () => (await import("@/screens/planner/overview-tab")).OverviewTab) },
            { path: "tasks", lazy: planner(async () => (await import("@/screens/planner/tasks-tab")).TasksTab) },
            { path: "budget", lazy: planner(async () => (await import("@/screens/planner/budget-tab")).BudgetTab) },
            { path: "vendors", lazy: planner(async () => (await import("@/screens/planner/vendors-tab")).VendorsTab) },
            { path: "people", lazy: planner(async () => (await import("@/screens/planner/people-tab")).PeopleTab) },
            { path: "settings", lazy: planner(async () => (await import("@/screens/planner/people-tab")).SettingsTab) },
          ],
        },
        { path: "payments", lazy: async () => ({ Component: (await import("@/screens/payments-screen")).PaymentsScreen }) },
        { path: "help", lazy: async () => ({ Component: (await import("@/screens/help-screen")).HelpScreen }) },
        { path: "catalog", lazy: async () => ({ Component: (await import("@/screens/catalog-screen")).CatalogScreen }) },
        { path: "pages/new", lazy: async () => ({ Component: (await import("@/screens/new-page-screen")).NewPageScreen }) },
        { path: "pages/:id/setup/:step?", lazy: async () => ({ Component: (await import("@/screens/page/setup-screen")).SetupScreen }) },
        {
          path: "pages/:id",
          element: <PageLayout />,
          children: [
            { index: true, lazy: async () => ({ Component: (await import("@/screens/page/overview-tab")).OverviewTab }) },
            { path: "edit", lazy: async () => ({ Component: (await import("@/screens/page/content-tab")).ContentTab }) },
            { path: "look", lazy: async () => ({ Component: (await import("@/screens/page/look-tab")).LookTab }) },
            { path: "recipients", lazy: async () => ({ Component: (await import("@/screens/page/recipients-tab")).RecipientsTab }) },
            { path: "responses", lazy: async () => ({ Component: (await import("@/screens/page/responses-tab")).ResponsesTab }) },
            { path: "checkin", lazy: async () => ({ Component: (await import("@/screens/page/checkin-tab")).CheckinTab }) },
            { path: "album", lazy: async () => ({ Component: (await import("@/screens/page/album-tab")).AlbumTab }) },
            { path: "bill", lazy: async () => ({ Component: (await import("@/screens/page/bill-tab")).BillTab }) },
            // Payment return links from before the bill replaced the plans.
            { path: "plan", element: <Navigate to="../bill" replace /> },
          ],
        },
        { path: "admin", lazy: async () => ({ Component: (await import("@/screens/admin-screen")).AdminScreen }) },
        { path: "admin/traffic", lazy: async () => ({ Component: (await import("@/screens/admin/admin-traffic-screen")).AdminTrafficScreen }) },
        { path: "admin/finance", lazy: async () => ({ Component: (await import("@/screens/admin/admin-finance-screen")).AdminFinanceScreen }) },
        { path: "admin/pages", lazy: async () => ({ Component: (await import("@/screens/admin/admin-pages-screen")).AdminPagesScreen }) },
        { path: "admin/users", lazy: async () => ({ Component: (await import("@/screens/admin/admin-users-screen")).AdminUsersScreen }) },
        { path: "admin/orders", lazy: async () => ({ Component: (await import("@/screens/admin/admin-orders-screen")).AdminOrdersScreen }) },
        { path: "admin/contacts", lazy: async () => ({ Component: (await import("@/screens/admin/admin-contacts-screen")).AdminContactsScreen }) },
        { path: "admin/prices", lazy: async () => ({ Component: (await import("@/screens/admin/admin-prices-screen")).AdminPricesScreen }) },
        { path: "admin/discounts", lazy: async () => ({ Component: (await import("@/screens/admin/admin-discounts-screen")).AdminDiscountsScreen }) },
        { path: "admin/reviews", lazy: async () => ({ Component: (await import("@/screens/admin/admin-reviews-screen")).AdminReviewsScreen }) },
        { path: "admin/templates", lazy: async () => ({ Component: (await import("@/screens/admin/admin-templates-screen")).AdminTemplatesScreen }) },
        { path: "admin/themes", lazy: async () => ({ Component: (await import("@/screens/admin/admin-themes-screen")).AdminThemesScreen }) },
        { path: "admin/occasions", lazy: async () => ({ Component: (await import("@/screens/admin/admin-occasions-screen")).AdminOccasionsScreen }) },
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
