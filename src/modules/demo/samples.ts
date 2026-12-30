import type { OccasionDetails } from "../../domain/occasion-content";
import type { Occasion, PersonRole } from "../../domain/occasions";

/** CC0 photos in public/assets/photos; where each comes from is in docs/DEMO-PHOTOS.md. */
export const DEMO_PHOTOS = [
  "baby", "balloons", "bouquet", "bride", "cake", "candles", "couple", "feet", "flowers", "gifts", "graduate", "grandparents", "groom", "hands", "holding", "home", "janur", "joglo", "lamp", "lanterns", "lights",
  "newborn", "orange-roses", "ornament", "posy", "rings", "roses", "snow-globe", "sunset", "tumpeng", "tumpeng-flowers",
] as const;
type Photo = (typeof DEMO_PHOTOS)[number];

/** Recordings nobody owns, in public/assets/music; where they come from is in docs/DEMO-PHOTOS.md too. */
export const DEMO_MUSIC = {
  soft: { file: "dreaming", title: "Träumerei", artist: "Robert Schumann, Musopen" },
  bright: { file: "allegretto", title: "Allegretto, KV 330", artist: "W. A. Mozart, Vadim Chaimovich" },
} as const;
const BRIGHT: readonly Occasion[] = ["birthday", "birthday_card", "khitanan", "baby_shower", "graduation", "gathering", "housewarming", "congratulations", "new_year", "lunar_new_year", "christmas"];
export const demoMusic = (occasion: Occasion) => DEMO_MUSIC[BRIGHT.includes(occasion) ? "bright" : "soft"];

type Sample = {
  /** Only where names say it all; other titles are translated in src/i18n/demo. */
  title?: string;
  sender?: string;
  cover: Photo;
  gallery: readonly Photo[];
  people?: readonly { role: PersonRole; name: string; age?: number; photo?: Photo }[];
  /** Events in order; their names come from the starter texts of the reader's language. */
  events?: readonly { from: string; to: string; hasDressCode?: boolean }[];
  venue?: string;
  address?: string;
  /** Numbers; the words are in src/i18n/demo. */
  details?: OccasionDetails;
  storyDates?: readonly string[];
  hasGifts?: boolean;
};

/** The parts of the invented pages that read the same in every language. Birth dates are left to demo-page.ts, which counts back from today. */
export const SAMPLES: Record<Occasion, Sample> = {
  wedding: {
    title: "Bagas & Anindya",
    cover: "couple",
    gallery: ["rings", "holding", "sunset", "bouquet"],
    people: [{ role: "groom", name: "Bagas Pratama", photo: "groom" }, { role: "bride", name: "Anindya Lestari", photo: "bride" }],
    events: [{ from: "08:00", to: "10:00" }, { from: "11:00", to: "14:00", hasDressCode: true }],
    venue: "Pendopo Ndalem Kencana",
    address: "Jl. Slamet Riyadi 120, Surakarta",
    storyDates: ["2021-03-14", "2025-11-08"],
    hasGifts: true,
  },
  birthday: {
    cover: "candles",
    gallery: ["balloons", "cake", "orange-roses"],
    people: [{ role: "celebrant", name: "Kirana Putri Pratama", age: 7 }],
    events: [{ from: "15:00", to: "17:00" }],
    address: "Jl. Kaliurang KM 7, Sleman",
  },
  aqiqah: {
    cover: "baby",
    gallery: ["feet", "flowers", "tumpeng"],
    people: [{ role: "child", name: "Arka Pramudya Wicaksana", photo: "newborn" }],
    events: [{ from: "10:00", to: "12:00" }],
    address: "Jl. Parangtritis 45, Yogyakarta",
    details: { birthWeight: "3200", birthLength: "50" },
  },
  khitanan: {
    cover: "tumpeng",
    gallery: ["joglo", "janur", "tumpeng-flowers"],
    people: [{ role: "child", name: "Raka Adi Wibowo", age: 10 }],
    events: [{ from: "09:00", to: "13:00" }],
    address: "Jl. Raya Klaten 8, Klaten",
    hasGifts: true,
  },
  syukuran: { cover: "tumpeng-flowers", gallery: ["home", "janur", "tumpeng"], people: [{ role: "host", name: "Budi Santoso" }], events: [{ from: "18:30", to: "21:00" }], address: "Perum Griya Asri B12, Semarang" },
  graduation: {
    cover: "graduate",
    gallery: ["posy", "balloons", "orange-roses"],
    people: [{ role: "graduate", name: "Sekar Ayu Nugroho", photo: "graduate" }],
    events: [{ from: "16:00", to: "19:00" }],
    address: "Jl. Diponegoro 34, Surakarta",
    storyDates: ["2022-08-14"],
  },
  gathering: { cover: "joglo", gallery: ["tumpeng", "home", "janur"], people: [{ role: "host", name: "Eyang Kartodikromo" }], events: [{ from: "09:00", to: "15:00", hasDressCode: true }], venue: "Omah Kebun", address: "Jl. Magelang KM 11, Sleman" },
  anniversary: {
    title: "Hadi & Ratna",
    cover: "grandparents",
    gallery: ["hands", "roses", "rings"],
    people: [{ role: "partner", name: "Hadi Lestari" }, { role: "partner", name: "Ratna Dewi" }],
    events: [{ from: "18:00", to: "21:00" }],
    venue: "Pendopo Agung",
    address: "Jl. Malioboro 60, Yogyakarta",
    details: { years: "25" },
    storyDates: ["2002-09-18", "2006-01-10"],
  },
  engagement: {
    title: "Raka & Nadira",
    cover: "rings",
    gallery: ["hands", "posy", "candles"],
    people: [{ role: "partner", name: "Raka Mahendra" }, { role: "partner", name: "Nadira Putri" }],
    events: [{ from: "16:00", to: "19:00" }],
    venue: "Taman Kencana",
    address: "Jl. Kaliurang KM 9, Sleman",
  },
  baby_shower: { cover: "posy", gallery: ["gifts", "cake", "flowers"], people: [{ role: "partner", name: "Laras Pramudya" }], events: [{ from: "15:00", to: "17:30" }], venue: "Kebun Kenanga", address: "Jl. Kenanga 5, Semarang" },
  housewarming: { sender: "Dimas & Ayu", cover: "home", gallery: ["flowers", "lights", "candles"], people: [{ role: "host", name: "Dimas & Ayu" }], events: [{ from: "17:00", to: "21:00" }], venue: "Omah Cempaka", address: "Jl. Cempaka 21, Yogyakarta" },
  eid_fitr: { cover: "lamp", gallery: ["home", "janur", "flowers"], hasGifts: true },
  christmas: { cover: "ornament", gallery: ["snow-globe", "gifts", "cake"] },
  lunar_new_year: { cover: "lanterns", gallery: ["lights", "roses", "orange-roses"], hasGifts: true },
  new_year: { sender: "Bagas & Anindya", cover: "lights", gallery: ["sunset", "candles", "snow-globe"] },
  thank_you: { cover: "flowers", gallery: ["posy", "roses", "hands"] },
  congratulations: { cover: "graduate", gallery: ["posy", "balloons", "orange-roses"] },
  birthday_card: { cover: "candles", gallery: ["cake", "balloons", "roses"], details: { turning: "70" }, hasGifts: true },
  valentine: { sender: "Bagas", cover: "roses", gallery: ["hands", "sunset", "candles"] },
  mothers_day: { cover: "posy", gallery: ["orange-roses", "holding", "bouquet"] },
};
