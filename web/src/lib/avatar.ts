import { useEffect, useState } from "react"
import { loadDrawing } from "./avatar-drawing"

/** The picture of an account, always the same for one id. Drawn in the browser: DiceBear is a library here, and no service hears about the user. */
export function useAvatar(userId: string): string | undefined {
  const [picture, setPicture] = useState<string>()
  useEffect(() => {
    let current = true
    // Without the drawings, the initials stay.
    loadDrawing().then((draw) => current && setPicture(draw(userId)), () => undefined)
    return () => {
      current = false
    }
  }, [userId])
  return picture
}
