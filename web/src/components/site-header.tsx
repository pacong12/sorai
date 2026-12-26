import { Fragment } from "react"
import { Link } from "react-router"
import { isStaff } from "@domain/platform-roles"
import type { Crumb } from "@/app/nav"
import { useSessionUser } from "@/app/session"
import { LanguageMenu } from "@/components/language-menu"
import { ModeToggle } from "@/components/mode-toggle"
import { NoticeBell } from "@/components/notice-bell"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { m } from "@/lib/i18n"

export function SiteHeader({ crumbs }: { crumbs: readonly Crumb[] }) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b">
      <div className="flex w-full min-w-0 items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ms-1" aria-label={m.toggleMenu} data-tour="menu" />
        <Separator orientation="vertical" className="mx-2 h-4 data-vertical:self-auto" />
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap">
            {crumbs.map(({ title, to }) =>
              to ? (
                <Fragment key={title}>
                  <BreadcrumbItem className="shrink-0 max-sm:hidden">
                    <BreadcrumbLink render={<Link to={to} />}>{title}</BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="max-sm:hidden rtl:rotate-180" />
                </Fragment>
              ) : (
                <BreadcrumbItem key={title} className="min-w-0">
                  <h1 aria-current="page" className="truncate text-base font-medium text-foreground">
                    {title}
                  </h1>
                </BreadcrumbItem>
              ),
            )}
          </BreadcrumbList>
        </Breadcrumb>
        <div className="ms-auto flex items-center">
          {!isStaff(useSessionUser().platformRole) && <span data-tour="bell"><NoticeBell /></span>}
          <LanguageMenu />
          <ModeToggle />
        </div>
      </div>
    </header>
  )
}
