import { isStaff, type PlatformRole } from "@domain/platform-roles"
import { BadgePercentIcon, BrushIcon, CalendarHeartIcon, ChartColumnIcon, CircleHelpIcon, CircleUserRoundIcon, ContactIcon, FileTextIcon, HeartHandshakeIcon, LayoutDashboardIcon, LayoutTemplateIcon, MessageSquareQuoteIcon, MusicIcon, PaletteIcon, ReceiptIcon, ScrollTextIcon, ShieldCheckIcon, TagIcon, UsersIcon, WalletIcon, type LucideIcon } from "lucide-react"
import { m, site } from "@/lib/i18n"

export type NavItem = { title: string; to: string; icon: LucideIcon }
type NavGroup = { label: string; items: NavItem[] }

const CUSTOMER_NAV: NavGroup[] = [
  {
    label: m.customerMenu,
    items: [
      { title: m.myPages, to: "/", icon: LayoutDashboardIcon },
      { title: m.designs, to: "/designs", icon: BrushIcon },
      { title: m.planner, to: "/planner", icon: HeartHandshakeIcon },
      { title: site.navCatalog, to: "/catalog", icon: LayoutTemplateIcon },
      { title: m.paymentsTitle, to: "/payments", icon: ReceiptIcon },
      { title: m.help, to: "/help", icon: CircleHelpIcon },
      { title: m.account, to: "/account", icon: CircleUserRoundIcon },
    ],
  },
]
/** The money of the business is for the owner; the API refuses support admins too. */
const FINANCE: NavItem = { title: "Keuangan", to: "/admin/finance", icon: WalletIcon }
const STAFF_NAV: NavGroup[] = [
  { label: "Utama", items: [{ title: "Ringkasan", to: "/admin", icon: ShieldCheckIcon }, { title: "Trafik", to: "/admin/traffic", icon: ChartColumnIcon }, FINANCE] },
  {
    label: "Operasional",
    items: [
      { title: "Semua halaman", to: "/admin/pages", icon: FileTextIcon },
      { title: "Pengguna", to: "/admin/users", icon: UsersIcon },
      { title: "Pesanan", to: "/admin/orders", icon: ReceiptIcon },
      { title: "Kontak", to: "/admin/contacts", icon: ContactIcon },
      { title: "Ulasan", to: "/admin/reviews", icon: MessageSquareQuoteIcon },
    ],
  },
  {
    label: "Katalog",
    items: [
      { title: "Harga", to: "/admin/prices", icon: TagIcon },
      { title: "Diskon", to: "/admin/discounts", icon: BadgePercentIcon },
      { title: "Template", to: "/admin/templates", icon: LayoutTemplateIcon },
      { title: "Tema", to: "/admin/themes", icon: PaletteIcon },
      { title: "Momen", to: "/admin/occasions", icon: CalendarHeartIcon },
      { title: "Pustaka musik", to: "/admin/music", icon: MusicIcon },
    ],
  },
  { label: "Sistem", items: [{ title: "Audit log", to: "/admin/audit", icon: ScrollTextIcon }] },
]

/** Admin accounts manage other people's pages; their own account is in the user menu (docs/ROLES.md §3). */
export function navFor(role: PlatformRole): NavGroup[] {
  if (!isStaff(role)) return CUSTOMER_NAV
  return role === "super_admin" ? STAFF_NAV : STAFF_NAV.map((group) => ({ ...group, items: group.items.filter((item) => item !== FINANCE) }))
}

const TITLES = new Map([...CUSTOMER_NAV, ...STAFF_NAV].flatMap((group) => group.items.map((item) => [item.to, item.title] as const)))

export type Crumb = { title: string; to?: string }

/** Where a screen sits; the last part is the screen itself. `pageTitle` arrives with the page's data. */
export function crumbsFor(pathname: string, pageTitle: string | null): Crumb[] {
  if (pathname.startsWith("/pages/")) return [{ title: m.myPages, to: "/" }, { title: pageTitle ?? "…" }]
  if (pathname.startsWith("/planner/")) return pageTitle ? [{ title: m.planner, to: "/planner" }, { title: pageTitle }] : [{ title: m.planner }]
  const title = TITLES.get(pathname) ?? m.dashboard
  return pathname.startsWith("/admin/") ? [{ title: "Admin", to: "/admin" }, { title }] : [{ title }]
}
