import { brandName } from "@/lib/brand"
import { textDirection } from "@i18n/locales"
import { locale, m } from "@/lib/i18n"
import { useSessionUser } from "@/app/session"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import { isStaff, type PlatformRole } from "@domain/platform-roles"
import { CircleUserRoundIcon, FileTextIcon, LayoutDashboardIcon, LayoutTemplateIcon, MusicIcon, ReceiptIcon, ScrollTextIcon, ShieldCheckIcon, TagIcon, UsersIcon, type LucideIcon } from "lucide-react"
import { NavLink, useLocation } from "react-router"

type NavItem = { title: string; to: string; icon: LucideIcon; visible: (role: PlatformRole) => boolean }

const everyone = () => true

// A role sees an item only once the feature behind it exists (docs/ROLES.md §3).
const MAIN_ITEMS: NavItem[] = [
  { title: m.myPages, to: "/", icon: LayoutDashboardIcon, visible: everyone },
  { title: m.account, to: "/account", icon: CircleUserRoundIcon, visible: everyone },
]
const STAFF_ITEMS: NavItem[] = [
  { title: "Ringkasan", to: "/admin", icon: ShieldCheckIcon, visible: isStaff },
  { title: "Semua halaman", to: "/admin/pages", icon: FileTextIcon, visible: isStaff },
  { title: "Pengguna", to: "/admin/users", icon: UsersIcon, visible: isStaff },
  { title: "Pesanan", to: "/admin/orders", icon: ReceiptIcon, visible: isStaff },
  { title: "Paket", to: "/admin/plans", icon: TagIcon, visible: isStaff },
  { title: "Template", to: "/admin/templates", icon: LayoutTemplateIcon, visible: isStaff },
  { title: "Pustaka musik", to: "/admin/music", icon: MusicIcon, visible: isStaff },
  { title: "Audit log", to: "/admin/audit", icon: ScrollTextIcon, visible: isStaff },
]

function NavGroup({ label, items }: { label: string; items: NavItem[] }) {
  const user = useSessionUser()
  const { pathname } = useLocation()
  const visible = items.filter((item) => item.visible(user.platformRole))
  if (visible.length === 0) return null
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {visible.map((item) => (
            <SidebarMenuItem key={item.to}>
              <SidebarMenuButton tooltip={item.title} isActive={pathname === item.to || (item.to === "/" && pathname.startsWith("/pages/"))} render={<NavLink to={item.to} end />}>
                <item.icon />
                <span>{item.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

/** Based on the shadcn sidebar-07 block: collapses to icons on desktop, a sheet on phones. */
export function AppSidebar() {
  return (
    <Sidebar collapsible="icon" side={textDirection(locale) === "rtl" ? "right" : "left"}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<NavLink to="/" />}>
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-semibold">
                {brandName.charAt(0)}
              </div>
              <span className="truncate text-base font-semibold">{brandName}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavGroup label={m.customerMenu} items={MAIN_ITEMS} />
        <NavGroup label="Admin" items={STAFF_ITEMS} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
