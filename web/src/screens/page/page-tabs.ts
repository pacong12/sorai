/** Four tabs. Edit and Guests hold several screens, each with its own address under the page. */
export const PAGE_TABS = [
  ["overview", [["overview", ""]]],
  ["edit", [["content", "edit"], ["look", "look"]]],
  ["guests", [["recipients", "recipients"], ["responses", "responses"], ["checkin", "checkin"], ["album", "album"]]],
  ["bill", [["bill", "bill"]]],
] as const

/** The tab and screen an address belongs to. A card has no check-in and no album. */
export function tabOf(path: string, isCard: boolean) {
  const [tab, all] = PAGE_TABS.find(([, screens]) => screens.some(([, address]) => address === path)) ?? PAGE_TABS[0]
  const screens = all.filter(([screen]) => !isCard || (screen !== "checkin" && screen !== "album"))
  return { tab, screens, screen: screens.find(([, address]) => address === path)?.[0] ?? screens[0]?.[0] ?? "overview" }
}
