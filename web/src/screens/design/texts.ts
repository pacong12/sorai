import { type DesignTexts, loadDesignTexts } from "@i18n/design-texts"
import { locale } from "@/lib/i18n"

/** Texts of the editor. Set once, before its screen is shown. */
export let t: DesignTexts

export async function initDesignTexts(): Promise<void> {
  t = await loadDesignTexts(locale)
}
