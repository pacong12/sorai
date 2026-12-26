export type PageKind = "invitation" | "card";
export type PersonRole = "groom" | "bride" | "celebrant" | "child" | "host" | "sender" | "partner" | "graduate";

export type OccasionSpec = {
  kind: PageKind;
  label: string;
  personRoles: readonly PersonRole[];
  /** Formal invitations greet "Kepada Yth."/"Dear"; cards and gatherings use the casual form. */
  register: "formal" | "casual";
};

export const OCCASIONS = {
  wedding: { kind: "invitation", label: "Pernikahan", personRoles: ["groom", "bride"], register: "formal" },
  birthday: { kind: "invitation", label: "Ulang Tahun", personRoles: ["celebrant"], register: "formal" },
  aqiqah: { kind: "invitation", label: "Aqiqah", personRoles: ["child", "host"], register: "formal" },
  khitanan: { kind: "invitation", label: "Khitanan", personRoles: ["child", "host"], register: "formal" },
  syukuran: { kind: "invitation", label: "Syukuran", personRoles: ["host"], register: "formal" },
  graduation: { kind: "invitation", label: "Wisuda", personRoles: ["graduate", "host"], register: "formal" },
  gathering: { kind: "invitation", label: "Gathering", personRoles: ["host"], register: "casual" },
  anniversary: { kind: "invitation", label: "Anniversary", personRoles: ["partner"], register: "formal" },
  engagement: { kind: "invitation", label: "Pertunangan", personRoles: ["partner"], register: "formal" },
  baby_shower: { kind: "invitation", label: "Baby Shower", personRoles: ["partner", "host"], register: "casual" },
  housewarming: { kind: "invitation", label: "Pindah Rumah", personRoles: ["host"], register: "casual" },
  eid_fitr: { kind: "card", label: "Idulfitri", personRoles: ["sender"], register: "casual" },
  christmas: { kind: "card", label: "Natal", personRoles: ["sender"], register: "casual" },
  lunar_new_year: { kind: "card", label: "Imlek", personRoles: ["sender"], register: "casual" },
  new_year: { kind: "card", label: "Tahun Baru", personRoles: ["sender"], register: "casual" },
  thank_you: { kind: "card", label: "Terima Kasih", personRoles: ["sender"], register: "casual" },
  congratulations: { kind: "card", label: "Selamat", personRoles: ["sender"], register: "casual" },
  birthday_card: { kind: "card", label: "Kartu Ulang Tahun", personRoles: ["sender"], register: "casual" },
  valentine: { kind: "card", label: "Valentine", personRoles: ["sender"], register: "casual" },
  mothers_day: { kind: "card", label: "Hari Ibu", personRoles: ["sender"], register: "casual" },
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
