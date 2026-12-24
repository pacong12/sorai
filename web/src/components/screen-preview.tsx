import { MonitorIcon, SmartphoneIcon } from "lucide-react"
import { useState } from "react"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { site } from "@/lib/i18n"
import { cn } from "cn"

export type Screen = "phone" | "desktop"

/** Starts on the kind of screen the owner is looking at. */
export const useScreen = () => useState<Screen>(() => (window.matchMedia("(min-width: 64rem)").matches ? "desktop" : "phone"))

/** Left out on small windows, where a page in desktop width cannot fit. */
export function ScreenToggle({ screen, onChange }: { screen: Screen; onChange: (screen: Screen) => void }) {
  return (
    <ToggleGroup variant="outline" aria-label={site.screenSize} value={[screen]} onValueChange={([next]) => (next === "phone" || next === "desktop") && onChange(next)} className="hidden lg:flex">
      <ToggleGroupItem value="phone">
        <SmartphoneIcon data-icon="inline-start" />
        {site.screens.phone}
      </ToggleGroupItem>
      <ToggleGroupItem value="desktop">
        <MonitorIcon data-icon="inline-start" />
        {site.screens.desktop}
      </ToggleGroupItem>
    </ToggleGroup>
  )
}

/** The guests' page at the real size of the chosen screen, never scaled down. */
export function ScreenPreview({ title, src, screen, className }: { title: string; src: string; screen: Screen; className?: string }) {
  return <iframe key={src} title={title} src={src} className={cn("mx-auto w-full rounded-lg border bg-muted", screen === "phone" && "max-w-104", className)} />
}
