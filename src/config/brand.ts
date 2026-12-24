// Single source for everything that changes on a rebrand (ARCHITECTURE.md §5).
export const brand = {
  name: "Sorai",
  tagline: "Undangan & ucapan penuh suka cita",
  supportEmail: "halo@sorai.id",
  /** PNG, because mail programs do not show SVG. */
  icon: "/brand/icon-192.png",
  watermark: "Dibuat dengan Sorai",
} as const;
