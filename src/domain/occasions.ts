export type PageKind = "invitation" | "card";
export type PersonRole = "groom" | "bride" | "celebrant" | "child" | "host" | "sender" | "partner" | "graduate";

export type OccasionSpec = {
  kind: PageKind;
  label: string;
  personRoles: readonly PersonRole[];
  /** Formal invitations greet "Kepada Yth."/"Dear"; cards and gatherings use the casual form. */
  register: "formal" | "casual";
  defaultTitle: string;
};

export const OCCASIONS = {
  wedding: { kind: "invitation", label: "Pernikahan", personRoles: ["groom", "bride"], register: "formal", defaultTitle: "The Wedding of" },
  birthday: { kind: "invitation", label: "Ulang Tahun", personRoles: ["celebrant"], register: "formal", defaultTitle: "Undangan Ulang Tahun" },
  aqiqah: { kind: "invitation", label: "Aqiqah", personRoles: ["child", "host"], register: "formal", defaultTitle: "Tasyakuran Aqiqah" },
  khitanan: { kind: "invitation", label: "Khitanan", personRoles: ["child", "host"], register: "formal", defaultTitle: "Tasyakuran Khitanan" },
  syukuran: { kind: "invitation", label: "Syukuran", personRoles: ["host"], register: "formal", defaultTitle: "Undangan Syukuran" },
  graduation: { kind: "invitation", label: "Wisuda", personRoles: ["graduate", "host"], register: "formal", defaultTitle: "Syukuran Wisuda" },
  gathering: { kind: "invitation", label: "Gathering", personRoles: ["host"], register: "casual", defaultTitle: "Undangan Gathering" },
  anniversary: { kind: "invitation", label: "Anniversary", personRoles: ["partner"], register: "formal", defaultTitle: "Perayaan Anniversary" },
  eid_fitr: { kind: "card", label: "Idulfitri", personRoles: ["sender"], register: "casual", defaultTitle: "Selamat Hari Raya Idulfitri" },
  christmas: { kind: "card", label: "Natal", personRoles: ["sender"], register: "casual", defaultTitle: "Selamat Hari Natal" },
  lunar_new_year: { kind: "card", label: "Imlek", personRoles: ["sender"], register: "casual", defaultTitle: "Selamat Tahun Baru Imlek" },
  new_year: { kind: "card", label: "Tahun Baru", personRoles: ["sender"], register: "casual", defaultTitle: "Selamat Tahun Baru" },
  thank_you: { kind: "card", label: "Terima Kasih", personRoles: ["sender"], register: "casual", defaultTitle: "Terima Kasih" },
  congratulations: { kind: "card", label: "Selamat", personRoles: ["sender"], register: "casual", defaultTitle: "Selamat!" },
  birthday_card: { kind: "card", label: "Kartu Ulang Tahun", personRoles: ["sender"], register: "casual", defaultTitle: "Selamat Ulang Tahun" },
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
