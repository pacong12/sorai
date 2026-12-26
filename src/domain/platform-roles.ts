export const PLATFORM_ROLES = ["customer", "marketing", "support_admin", "super_admin"] as const;
export type PlatformRole = (typeof PLATFORM_ROLES)[number];

const KNOWN: readonly string[] = PLATFORM_ROLES;
const isPlatformRole = (value: unknown): value is PlatformRole => typeof value === "string" && KNOWN.includes(value);

/** Unknown values fall back to the least-privileged role. */
export const parsePlatformRole = (value: unknown): PlatformRole => (isPlatformRole(value) ? value : "customer");

export const isStaff = (role: PlatformRole) => role === "support_admin" || role === "super_admin";

/** T-102: makes pages like any customer, but the team's own examples cost nothing. */
export const publishesFree = (role: PlatformRole) => role === "marketing";

export const PLATFORM_ROLE_LABELS: Record<PlatformRole, string> = {
  customer: "Pelanggan",
  marketing: "Marketing (terbit gratis)",
  support_admin: "Admin support",
  super_admin: "Super admin",
};
