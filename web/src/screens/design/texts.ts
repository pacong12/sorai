import { type DesignTexts, loadDesignTexts } from "@i18n/design-texts"
import type { TokenNames } from "@domain/design/edit"
import { locale } from "@/lib/i18n"

/** Texts of the editor. Set once, before its screen is shown. */
export let t: DesignTexts

export async function initDesignTexts(): Promise<void> {
  t = await loadDesignTexts(locale)
}

/** What the owner reads where the design holds a token. */
export const tokenNames = (): TokenNames => ({ guest: t.addGuest, sender: t.addSender, people: t.addPeople, date: t.addDate, time: t.addTime, place: t.addPlace })
