import { useEffect } from "react"
import { type DesignFont, fontSheet } from "@domain/design/fonts"

/** Asks for the rules of these fonts once; the browser then fetches only the letters on screen. */
export function useFonts(fonts: readonly DesignFont[]) {
  const wanted = [...new Set(fonts)].sort().join()
  useEffect(() => {
    for (const font of wanted.split(",").filter(Boolean) as DesignFont[]) {
      const href = fontSheet(font)
      if (document.head.querySelector(`link[href="${href}"]`)) continue
      document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href }))
    }
  }, [wanted])
}
