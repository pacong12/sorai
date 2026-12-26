/** Whose prices a visitor sees. Indonesia pays in rupiah by QRIS, everyone else in US dollars. */
export const REGIONS = ["id", "mid", "high"] as const;
export type Region = (typeof REGIONS)[number];
export const CURRENCIES = ["IDR", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const isCurrency = (value: string): value is Currency => CURRENCIES.some((known) => known === value);

/** An item is free in every region or in none, so questions about "free" may be asked with these prices. */
export const BASE_REGION: Region = "id";

export const currencyOf = (region: Region): Currency => (region === "id" ? "IDR" : "USD");

/** Countries where the full price is out of proportion to local incomes, roughly the World Bank's low and middle income groups. */
const MID_COUNTRIES = new Set(
  "AL AM AO AR AZ BA BD BF BI BJ BO BR BT BW BY BZ CD CF CG CI CM CN CO CR CU CV DJ DM DO DZ EC EG ER ET FJ GA GD GE GH GM GN GQ GT GW HN HT IN IQ IR JM JO KE KG KH KM KZ LA LB LC LK LR LS LY MA MD ME MG MH MK ML MM MN MR MU MV MW MX MY MZ NA NE NG NI NP PE PG PH PK PS PY RS RW SB SD SL SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TV TZ UA UG UZ VC VE VN VU WS XK YE ZA ZM ZW".split(" "),
);

/** `country` is what Cloudflare says (ISO 3166-1, "XX" when unknown, "T1" for Tor). Without Cloudflare, as on a developer's machine, prices are the base ones. */
export function regionOfCountry(country: string | undefined): Region {
  if (!country) return BASE_REGION;
  const code = country.toUpperCase();
  if (code === "ID") return "id";
  return MID_COUNTRIES.has(code) ? "mid" : "high";
}

/** A guess can be wrong, for a traveller for one: they pick the currency. Dollars picked from Indonesia cost the full price. */
export function regionFor(country: string | undefined, chosen: Currency | undefined): Region {
  const guess = regionOfCountry(country);
  if (chosen === "IDR") return "id";
  if (chosen === "USD" && guess === "id") return "high";
  return guess;
}
