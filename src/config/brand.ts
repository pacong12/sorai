// Single source for everything that changes on a rebrand (ARCHITECTURE.md §5).
export const brand = {
  name: "Wrenletters",
  supportEmail: "hello@wrenletters.online",
  /** PNG, because mail programs do not show SVG. */
  icon: "/brand/icon-192.png",
  /** The registered business behind the site, shown on the legal pages. Public: no street address, tax number or ID number here. */
  company: { name: "PT Griya Srawung Murakabi", address: "Kabupaten Cilacap, Jawa Tengah, Indonesia" },
  /** When the legal texts in src/i18n/legal last changed. */
  legalDate: "2026-12-28",
  /** When the words of the marketing pages last changed, for the sitemap. Search engines stop believing a date that moves without a reason. */
  siteDate: "2026-12-30",
  /** When the words of /about last changed. */
  aboutDate: "2026-12-31",
  indexNowKey: "c7ee9306b4ede826ef719eda72d7bf17",
} as const;
