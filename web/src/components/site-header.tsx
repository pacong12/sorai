import { LanguageMenu } from "@/components/language-menu"
import { ModeToggle } from "@/components/mode-toggle"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { m } from "@/lib/i18n"

export function SiteHeader({ title }: { title: string }) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b">
      <div className="flex w-full min-w-0 items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ms-1" aria-label={m.toggleMenu} />
        <Separator orientation="vertical" className="mx-2 h-4 data-vertical:self-auto" />
        <h1 className="min-w-0 truncate text-base font-medium">{title}</h1>
        <div className="ms-auto flex items-center">
          <LanguageMenu />
          <ModeToggle />
        </div>
      </div>
    </header>
  )
}
