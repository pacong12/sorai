import { COUNTRY_CODES, callingCode, DEFAULT_COUNTRY } from "@domain/phone"
import type { Option } from "@/components/form-fields"
import { locale } from "@/lib/i18n"

const names = new Intl.DisplayNames([locale], { type: "region" })
// Keeps the + in front of the code when the list is right-to-left.
const LEFT_TO_RIGHT = "\u200e"
const option = (country: (typeof COUNTRY_CODES)[number]): Option => [country, `${names.of(country) ?? country} (${LEFT_TO_RIGHT}+${callingCode(country)})`]

/** Indonesia first, then every other country by its name in the reader's language. */
export const COUNTRY_OPTIONS: readonly Option[] = [
  option(DEFAULT_COUNTRY),
  ...COUNTRY_CODES.filter((country) => country !== DEFAULT_COUNTRY)
    .map(option)
    .sort((a, b) => a[1].localeCompare(b[1], locale)),
]
