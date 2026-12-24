import { type CountryCode, getCountries, getCountryCallingCode, isSupportedCountry, parsePhoneNumberFromString } from "libphonenumber-js";

export type { CountryCode };
export const DEFAULT_COUNTRY: CountryCode = "ID";
export const COUNTRY_CODES: readonly CountryCode[] = getCountries();

const INTERNATIONAL_CALL_PREFIX = /^\s*00/;
const INDONESIAN_MOBILE = /^628/;

export const isCountryCode = (value: string): value is CountryCode => isSupportedCountry(value);
export const callingCode = (country: CountryCode): string => getCountryCallingCode(country);

/**
 * Normalizes a phone number to the digits wa.me expects: calling code first, no "+".
 * Numbers written without "+" or "00" are read as numbers of `country`.
 */
export function normalizePhone(raw: string, country: CountryCode = DEFAULT_COUNTRY): string | null {
  const parsed = parsePhoneNumberFromString(raw.replace(INTERNATIONAL_CALL_PREFIX, "+"), { defaultCountry: country, extract: false });
  if (!parsed?.isValid() || parsed.ext) return null;
  const digits = parsed.number.slice(1);
  // Indonesian landlines are a common paste mistake and cannot receive the invitation.
  if (parsed.countryCallingCode === "62" && !INDONESIAN_MOBILE.test(digits)) return null;
  return digits;
}

/** The country most of these normalized numbers belong to, so the form starts on the right one. */
export function mostCommonCountry(phones: readonly (string | null)[]): CountryCode {
  const counts = new Map<CountryCode, number>();
  for (const phone of phones) {
    const country = phone ? parsePhoneNumberFromString(`+${phone}`)?.country : undefined;
    if (country) counts.set(country, (counts.get(country) ?? 0) + 1);
  }
  let best = DEFAULT_COUNTRY;
  for (const [country, count] of counts) if (count > (counts.get(best) ?? 0)) best = country;
  return best;
}
