export type PageKind = "invitation" | "card";
export type PersonRole = "groom" | "bride" | "celebrant" | "child" | "host" | "sender";

export type OccasionSpec = {
  kind: PageKind;
  label: string;
  personRoles: readonly PersonRole[];
  greeting: string;
  defaultTitle: string;
};

export const OCCASIONS = {
  wedding: {
    kind: "invitation",
    label: "Pernikahan",
    personRoles: ["groom", "bride"],
    greeting: "Kepada Yth.",
    defaultTitle: "The Wedding of",
  },
  birthday: {
    kind: "invitation",
    label: "Ulang Tahun",
    personRoles: ["celebrant"],
    greeting: "Kepada Yth.",
    defaultTitle: "Undangan Ulang Tahun",
  },
  eid_fitr: {
    kind: "card",
    label: "Idulfitri",
    personRoles: ["sender"],
    greeting: "Untuk",
    defaultTitle: "Selamat Hari Raya Idulfitri",
  },
} as const satisfies Record<string, OccasionSpec>;

export type Occasion = keyof typeof OCCASIONS;

export const PERSON_ROLE_LABELS: Record<PersonRole, string> = {
  groom: "Mempelai pria",
  bride: "Mempelai wanita",
  celebrant: "Yang berulang tahun",
  child: "Anak",
  host: "Tuan rumah",
  sender: "Pengirim",
};

export function isOccasion(value: string): value is Occasion {
  return Object.hasOwn(OCCASIONS, value);
}

export function occasionSpec(occasion: string): OccasionSpec | undefined {
  return isOccasion(occasion) ? OCCASIONS[occasion] : undefined;
}
