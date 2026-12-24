// Single source for everything that changes on a rebrand (ARCHITECTURE.md §5).
export const brand = {
  name: "Sorai",
  tagline: "Undangan & ucapan penuh suka cita",
  supportEmail: "halo@sorai.id",
  /** PNG, because mail programs do not show SVG. */
  icon: "/brand/icon-192.png",
  /** The registered business behind the site, shown on the legal pages. Public: no street address, tax number or ID number here. */
  company: { name: "PT Griya Srawung Murakabi", address: "Kabupaten Cilacap, Jawa Tengah, Indonesia" },
  /** When the legal texts in src/i18n/legal last changed. */
  legalDate: "2026-12-25",
  watermark: "Dibuat dengan Sorai",
} as const;
