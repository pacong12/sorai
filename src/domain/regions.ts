/**
 * Whose prices a visitor sees. Indonesia pays in rupiah by QRIS. Malaysia, India, Korea and the euro countries pay in their own
 * money (T-144), which is also what makes Polar offer UPI, Kakao Pay or iDEAL. Everyone else pays in US dollars.
 */
export const REGIONS = ["id", "my", "in", "kr", "eu", "mid", "high"] as const;
export type Region = (typeof REGIONS)[number];
export const CURRENCIES = ["IDR", "USD", "MYR", "INR", "KRW", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const isCurrency = (value: string): value is Currency => CURRENCIES.some((known) => known === value);

/** An item is free in every region or in none, so questions about "free" may be asked with these prices. */
export const BASE_REGION: Region = "id";

const CURRENCY_OF: Record<Region, Currency> = { id: "IDR", my: "MYR", in: "INR", kr: "KRW", eu: "EUR", mid: "USD", high: "USD" };
export const currencyOf = (region: Region): Currency => CURRENCY_OF[region];

/** The dollar prices of someone who would rather not pay in their own money. Dollars picked from Indonesia cost the full price. */
const DOLLARS_OF: Record<Region, "mid" | "high"> = { id: "high", my: "mid", in: "mid", kr: "high", eu: "high", mid: "mid", high: "high" };
export const dollarRegion = (region: Region): "mid" | "high" => DOLLARS_OF[region];

const OWN_MONEY: Partial<Record<string, Region>> = { ID: "id", MY: "my", IN: "in", KR: "kr" };
const EURO_COUNTRIES = new Set("AD AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MC MT NL PT SI SK SM VA".split(" "));

/** Countries where the full price is out of proportion to local incomes, roughly the World Bank's low and middle income groups. */
const MID_COUNTRIES = new Set(
  "AL AM AO AR AZ BA BD BF BI BJ BO BR BT BW BY BZ CD CF CG CI CM CN CO CR CU CV DJ DM DO DZ EC EG ER ET FJ GA GD GE GH GM GN GQ GT GW HN HT IN IQ IR JM JO KE KG KH KM KZ LA LB LC LK LR LS LY MA MD ME MG MH MK ML MM MN MR MU MV MW MX MY MZ NA NE NG NI NP PE PG PH PK PS PY RS RW SB SD SL SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TV TZ UA UG UZ VC VE VN VU WS XK YE ZA ZM ZW".split(" "),
);

/** `country` is what Cloudflare says (ISO 3166-1, "XX" when unknown, "T1" for Tor). Without Cloudflare, as on a developer's machine, prices are the base ones. */
export function regionOfCountry(country: string | undefined): Region {
  if (!country) return BASE_REGION;
  const code = country.toUpperCase();
  const own = OWN_MONEY[code] ?? (EURO_COUNTRIES.has(code) ? "eu" : undefined);
  if (own) return own;
  return MID_COUNTRIES.has(code) ? "mid" : "high";
}

/** A guess can be wrong, for a traveller for one: they pick the currency. Another country's own money cannot be picked, or everyone would pay its prices. */
export function regionFor(country: string | undefined, chosen: Currency | undefined): Region {
  const guess = regionOfCountry(country);
  if (chosen === "IDR") return "id";
  return chosen === "USD" ? dollarRegion(guess) : guess;
}

/** What a buyer in this country may pay in. */
export const currenciesFor = (country: string | undefined): Currency[] => CURRENCIES.filter((currency) => currency === "IDR" || currency === "USD" || currency === currencyOf(regionOfCountry(country)));

const CARDS = ["Visa", "Mastercard", "Apple Pay", "Google Pay", "Link"];
const USD_WAYS: Partial<Record<string, readonly string[]>> = {
  US: ["Amazon Pay", "Cash App Pay"],
  DE: ["Amazon Pay"],
  CN: ["Alipay", "WeChat Pay"],
  HK: ["Alipay", "WeChat Pay"],
  MO: ["Alipay", "WeChat Pay"],
};
const EUR_WAYS: Partial<Record<string, { name: string; minimum: number }>> = {
  NL: { name: "iDEAL / Wero", minimum: 1 },
  BE: { name: "Bancontact", minimum: 45 },
  AT: { name: "EPS", minimum: 100 },
};

/** Examples for a one-time checkout. Polar determines final eligibility: https://polar.sh/docs/features/checkout/payment-methods */
export function waysToPay(currency: Currency, country: string | undefined, amount: number): readonly string[] {
  const code = country?.toUpperCase() ?? "";
  switch (currency) {
    case "IDR": return ["QRIS"];
    case "KRW": return amount >= 675 ? ["Kakao Pay", "Naver Pay", "Samsung Pay", "Korean cards", ...CARDS] : CARDS;
    case "INR": return amount >= 5_000 && amount <= 10_000_000 ? ["UPI", ...CARDS] : CARDS;
    case "USD": return amount >= 50 ? [...(USD_WAYS[code] ?? []), ...CARDS] : CARDS;
    case "EUR": {
      const method = EUR_WAYS[code];
      return method && amount >= method.minimum ? [method.name, ...CARDS] : CARDS;
    }
    case "MYR": return CARDS;
  }
}
