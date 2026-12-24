import { TIMEZONES } from "../../domain/timezones";
import type { Option, OptionGroup } from "../ui";

const INDONESIA: readonly Option[] = [
  ["Asia/Jakarta", "WIB (Jakarta)"],
  ["Asia/Makassar", "WITA (Makassar)"],
  ["Asia/Jayapura", "WIT (Jayapura)"],
];

const REGION_LABELS: Record<string, string> = {
  Africa: "Afrika",
  America: "Amerika",
  Antarctica: "Antarktika",
  Arctic: "Arktik",
  Asia: "Asia",
  Atlantic: "Atlantik",
  Australia: "Australia",
  Europe: "Eropa",
  Indian: "Samudra Hindia",
  Pacific: "Pasifik",
};

/** "America/Argentina/Buenos_Aires" → "Argentina / Buenos Aires". */
const placeLabel = (zone: string) => zone.split("/").slice(1).join(" / ").replaceAll("_", " ");

function buildGroups(): OptionGroup[] {
  const listed = new Set(INDONESIA.map(([zone]) => zone));
  const regions = new Map<string, Option[]>();
  for (const zone of TIMEZONES) {
    if (listed.has(zone)) continue;
    const region = zone.split("/")[0] ?? "";
    const options = regions.get(region) ?? [];
    options.push([zone, placeLabel(zone)]);
    regions.set(region, options);
  }
  return [
    { label: "Indonesia", options: INDONESIA },
    ...[...regions].map(([region, options]) => ({ label: REGION_LABELS[region] ?? region, options })),
  ];
}

export const TIMEZONE_GROUPS: readonly OptionGroup[] = buildGroups();
