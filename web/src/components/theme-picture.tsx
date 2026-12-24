import { cn } from "cn"
import { scenePicture, type PageTheme } from "@domain/themes"

const PICTURES = Object.fromEntries(
  Object.entries(import.meta.glob<string>("../assets/scenes/*.svg", { eager: true, query: "?url", import: "default" })).map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1, -".svg".length), url]),
)

/** The theme's cover drawing for an occasion, standing still. The theme or template is always named in text next to it. */
export function ThemePicture({ theme, occasion = "", className }: { theme: PageTheme; occasion?: string; className?: string }) {
  return <img src={PICTURES[scenePicture(theme, occasion)]} alt="" loading="lazy" className={cn("rounded-md object-cover", className)} />
}
