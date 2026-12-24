import { COUNTRY_CODES, callingCode, DEFAULT_COUNTRY } from "../../domain/phone";
import type { Option } from "../ui";

const names = new Intl.DisplayNames(["id"], { type: "region" });
const option = (country: (typeof COUNTRY_CODES)[number]): Option => [country, `${names.of(country) ?? country} (+${callingCode(country)})`];

/** Indonesia first, then every other country by its Indonesian name. */
export const COUNTRY_OPTIONS: readonly Option[] = [
  option(DEFAULT_COUNTRY),
  ...COUNTRY_CODES.filter((country) => country !== DEFAULT_COUNTRY)
    .map(option)
    .sort((a, b) => a[1].localeCompare(b[1], "id")),
];
