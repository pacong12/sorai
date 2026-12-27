import { brandName } from "@/lib/brand"
import { textDirection } from "@i18n/locales"
import { locale } from "@/lib/i18n"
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
import { navFor, type NavItem } from "@/app/nav"
import { NavLink, useLocation } from "react-router"

function NavGroup({ label, items }: { label: string; items: NavItem[] }) {
  const { pathname } = useLocation()
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.to}>
              <SidebarMenuButton tooltip={item.title} isActive={pathname === item.to || (item.to === "/" && pathname.startsWith("/pages/")) || (item.to === "/planner" && pathname.startsWith("/planner/"))} render={<NavLink to={item.to} end data-tour={item.to} />}>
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
  const groups = navFor(useSessionUser().platformRole)
  return (
    <Sidebar collapsible="icon" side={textDirection(locale) === "rtl" ? "right" : "left"}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<NavLink to="/" />}>
              <img src="/brand/logo.svg" alt="" className="size-8" />
              <span className="truncate text-base font-semibold">{brandName}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((group) => (
          <NavGroup key={group.label} {...group} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
