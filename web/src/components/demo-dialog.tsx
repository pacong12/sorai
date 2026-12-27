import { useState, type ReactNode } from "react"
import type { Occasion } from "@domain/occasions"
import { demoPath } from "@domain/demo-path"
import { formatChoices, type PageFormat } from "@domain/page-formats"
import type { PageTheme } from "@domain/themes"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ScreenPreview, ScreenToggle, useScreen } from "@/components/screen-preview"
import { site } from "@/lib/i18n"
import { cn } from "cn"

type DemoDialogProps = { occasion: Occasion; template: { name: string; theme: PageTheme }; format?: PageFormat; tint?: string; /** What to do with the look on screen, such as a button that uses it. */ action?: (format: PageFormat) => ReactNode }

/** A finished sample page on a phone or a desktop, in each format the occasion offers. */
export function DemoDialog({ occasion, template, format: first, tint, action }: DemoDialogProps) {
  const formats = formatChoices(occasion)
  const [format, setFormat] = useState<PageFormat>(first ?? formats[0] ?? "scroll")
  const [screen, setScreen] = useScreen()
  const address = demoPath(occasion, template.theme, format, tint)
  return (
    <Dialog onOpenChange={(open) => open && first && setFormat(first)}>
      <DialogTrigger render={<Button size="sm" variant="outline" aria-label={`${site.seeDemo}: ${template.name}`} />}>{site.seeDemo}</DialogTrigger>
      <DialogContent className={cn("h-[calc(100svh-1rem)] grid-rows-[auto_auto_minmax(0,1fr)_auto]", screen === "desktop" ? "sm:max-w-[calc(100%-2rem)]" : "sm:max-w-xl")}>
        <DialogHeader>
          <DialogTitle>{template.name}</DialogTitle>
          <DialogDescription>{site.sampleNote}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap justify-between gap-2">
          <ToggleGroup variant="outline" aria-label={site.format} value={[format]} onValueChange={(next) => setFormat(formats.find((choice) => choice === next[0]) ?? format)} className="flex-wrap">
            {formats.map((choice) => (
              <ToggleGroupItem key={choice} value={choice}>
                {site.formats[choice]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <ScreenToggle screen={screen} onChange={setScreen} />
        </div>
        <ScreenPreview title={`${site.seeDemo}: ${template.name}`} src={address} screen={screen} className="h-full" />
        <DialogFooter>
          <Button variant="outline" render={<a href={address} target="_blank" rel="noopener" />}>
            {site.openFull}
          </Button>
          {action?.(format)}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
