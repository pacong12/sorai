export const PLATFORM_ROLES = ["customer", "support_admin", "super_admin"] as const;
export type PlatformRole = (typeof PLATFORM_ROLES)[number];

const KNOWN: readonly string[] = PLATFORM_ROLES;
const isPlatformRole = (value: unknown): value is PlatformRole => typeof value === "string" && KNOWN.includes(value);

/** Unknown values fall back to the least-privileged role. */
export const parsePlatformRole = (value: unknown): PlatformRole => (isPlatformRole(value) ? value : "customer");

export const isStaff = (role: PlatformRole) => role === "support_admin" || role === "super_admin";

export const PLATFORM_ROLE_LABELS: Record<PlatformRole, string> = {
  customer: "Pelanggan",
  support_admin: "Admin support",
  super_admin: "Super admin",
};
