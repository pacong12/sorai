import "driver.js/dist/driver.css"
import { driver, type DriveStep } from "driver.js"
import { locale, m } from "@/lib/i18n"
import { textDirection } from "@i18n/locales"

const SEEN = "tour-seen"
const CALM = "(prefers-reduced-motion: reduce)"

export function hasSeenTour(): boolean {
  try {
    return localStorage.getItem(SEEN) !== null
  } catch {
    // Without storage the tour would come back on every visit.
    return true
  }
}

const target = (name: string) => `[data-tour="${name}"]`

/** T-085: shows a new customer the few places they need. Only what is on the screen: on a phone the menu itself takes the place of its items. */
export function startTour(): void {
  const isVisible = (name: string) => {
    const element = document.querySelector(target(name))
    return element !== null && element.getClientRects().length > 0
  }
  const hasMenu = isVisible("/catalog")
  const stops = ["new", ...(hasMenu ? ["/catalog", "bell", "/help"] : ["menu", "bell"])] as (keyof typeof m.tour)[]
  const steps = stops.filter(isVisible).map((name): DriveStep => ({ element: target(name), popover: { title: m.tour[name][0], description: m.tour[name][1] } }))
  if (steps.length === 0) return
  try {
    localStorage.setItem(SEEN, "1")
  } catch {
    // Shown now, and perhaps again next time.
  }
  driver({
    steps,
    animate: !window.matchMedia(CALM).matches,
    showProgress: true,
    progressText: "{{current}} / {{total}}",
    nextBtnText: m.tourNext,
    prevBtnText: m.tourBack,
    doneBtnText: m.tourDone,
    closeBtnLabel: m.close,
    popoverClass: "app-tour",
    stageRadius: 8,
    onPopoverRender: ({ wrapper }) => wrapper.setAttribute("dir", textDirection(locale)),
  }).drive()
}
