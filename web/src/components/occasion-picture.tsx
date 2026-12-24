import { cn } from "cn"
import type { Occasion } from "@domain/occasions"

const PICTURES = Object.fromEntries(
  Object.entries(import.meta.glob<string>("../assets/art/*.svg", { eager: true, query: "?url", import: "default" })).map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1, -".svg".length), url]),
)

/** The landing page's drawing of an occasion, which is always named in text next to it. */
export function OccasionPicture({ occasion, className }: { occasion: Occasion; className?: string }) {
  return <img src={PICTURES[occasion]} alt="" loading="lazy" width="240" height="160" className={cn("aspect-3/2 object-cover", className)} />
}
