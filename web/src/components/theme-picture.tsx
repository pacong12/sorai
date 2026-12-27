import { cn } from "cn"
import { scenePicture, type PageTheme } from "@domain/themes"

const PICTURES = Object.fromEntries(
  Object.entries(import.meta.glob<string>("../assets/scenes/*.svg", { eager: true, query: "?url", import: "default" })).map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1, -".svg".length), url]),
)

/** The theme's cover drawing for an occasion, standing still. The theme or template is always named in text next to it. */
export function ThemePicture({ theme, occasion = "", tint, className }: { theme: PageTheme; occasion?: string; /** One of the theme's colors; its own when left out. */ tint?: string; className?: string }) {
  return <img src={PICTURES[scenePicture(theme, occasion, tint)]} alt="" loading="lazy" className={cn("rounded-md object-cover", className)} />
}
