export type PageKind = "invitation" | "card";
export type PersonRole = "groom" | "bride" | "celebrant" | "child" | "host" | "sender" | "partner" | "graduate";
export type OccasionTheme = "wedding" | "birthday" | "eid" | "warm" | "festive" | "brand";

export type OccasionSpec = {
  kind: PageKind;
  label: string;
  personRoles: readonly PersonRole[];
  greeting: string;
  defaultTitle: string;
  theme: OccasionTheme;
};

export const OCCASIONS = {
  wedding: { kind: "invitation", label: "Pernikahan", personRoles: ["groom", "bride"], greeting: "Kepada Yth.", defaultTitle: "The Wedding of", theme: "wedding" },
  birthday: { kind: "invitation", label: "Ulang Tahun", personRoles: ["celebrant"], greeting: "Kepada Yth.", defaultTitle: "Undangan Ulang Tahun", theme: "birthday" },
  aqiqah: { kind: "invitation", label: "Aqiqah", personRoles: ["child", "host"], greeting: "Kepada Yth.", defaultTitle: "Tasyakuran Aqiqah", theme: "warm" },
  khitanan: { kind: "invitation", label: "Khitanan", personRoles: ["child", "host"], greeting: "Kepada Yth.", defaultTitle: "Tasyakuran Khitanan", theme: "warm" },
  syukuran: { kind: "invitation", label: "Syukuran", personRoles: ["host"], greeting: "Kepada Yth.", defaultTitle: "Undangan Syukuran", theme: "warm" },
  graduation: { kind: "invitation", label: "Wisuda", personRoles: ["graduate", "host"], greeting: "Kepada Yth.", defaultTitle: "Syukuran Wisuda", theme: "warm" },
  gathering: { kind: "invitation", label: "Gathering", personRoles: ["host"], greeting: "Untuk", defaultTitle: "Undangan Gathering", theme: "brand" },
  anniversary: { kind: "invitation", label: "Anniversary", personRoles: ["partner"], greeting: "Kepada Yth.", defaultTitle: "Perayaan Anniversary", theme: "wedding" },
  eid_fitr: { kind: "card", label: "Idulfitri", personRoles: ["sender"], greeting: "Untuk", defaultTitle: "Selamat Hari Raya Idulfitri", theme: "eid" },
  christmas: { kind: "card", label: "Natal", personRoles: ["sender"], greeting: "Untuk", defaultTitle: "Selamat Hari Natal", theme: "festive" },
  lunar_new_year: { kind: "card", label: "Imlek", personRoles: ["sender"], greeting: "Untuk", defaultTitle: "Selamat Tahun Baru Imlek", theme: "festive" },
  new_year: { kind: "card", label: "Tahun Baru", personRoles: ["sender"], greeting: "Untuk", defaultTitle: "Selamat Tahun Baru", theme: "festive" },
  thank_you: { kind: "card", label: "Terima Kasih", personRoles: ["sender"], greeting: "Untuk", defaultTitle: "Terima Kasih", theme: "brand" },
  congratulations: { kind: "card", label: "Selamat", personRoles: ["sender"], greeting: "Untuk", defaultTitle: "Selamat!", theme: "brand" },
  birthday_card: { kind: "card", label: "Kartu Ulang Tahun", personRoles: ["sender"], greeting: "Untuk", defaultTitle: "Selamat Ulang Tahun", theme: "birthday" },
} as const satisfies Record<string, OccasionSpec>;

export type Occasion = keyof typeof OCCASIONS;

export const PERSON_ROLE_LABELS: Record<PersonRole, string> = {
  groom: "Mempelai pria",
  bride: "Mempelai wanita",
  celebrant: "Yang berulang tahun",
  child: "Anak",
  host: "Tuan rumah",
  sender: "Pengirim",
  partner: "Pasangan",
  graduate: "Wisudawan/wisudawati",
};

export function isOccasion(value: string): value is Occasion {
  return Object.hasOwn(OCCASIONS, value);
}

export function occasionSpec(occasion: string): OccasionSpec | undefined {
  return isOccasion(occasion) ? OCCASIONS[occasion] : undefined;
}
