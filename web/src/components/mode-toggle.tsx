import { MoonIcon, SunIcon } from "lucide-react"
import { useTheme } from "next-themes"
import { m } from "@/lib/i18n"
import { Button } from "@/components/ui/button"

/** One click flips between light and dark; until the first click the system theme applies. */
export function ModeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const next = resolvedTheme === "dark" ? "light" : "dark"
  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative"
      aria-label={next === "dark" ? m.darkMode : m.lightMode}
      onClick={() => setTheme(next)}
    >
      <SunIcon className="scale-100 rotate-0 transition-transform dark:scale-0 dark:-rotate-90" />
      <MoonIcon className="absolute scale-0 rotate-90 transition-transform dark:scale-100 dark:rotate-0" />
    </Button>
  )
}
