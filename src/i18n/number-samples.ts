import type { Locale } from "./locales";

/** T-118: what the numbers of the demo count, for every occasion alike. */
const VALUES = ["365", "52", "1.204", "1"] as const;
const LABELS: Record<Locale, readonly [string, string, string, string]> = {
  id: ["hari bersama kamu", "akhir pekan yang seru", "foto yang kita simpan", "orang yang selalu ada"],
  en: ["days with you", "weekends worth keeping", "photos we saved", "person who was always there"],
  ms: ["hari bersama kamu", "hujung minggu yang seronok", "foto yang kita simpan", "orang yang sentiasa ada"],
  es: ["días contigo", "fines de semana para recordar", "fotos que guardamos", "persona que siempre estuvo ahí"],
  pt: ["dias com você", "fins de semana para lembrar", "fotos que guardamos", "pessoa que sempre esteve lá"],
  fr: ["jours avec toi", "week-ends à retenir", "photos gardées", "personne toujours là"],
  de: ["Tage mit dir", "Wochenenden zum Erinnern", "gespeicherte Fotos", "Mensch, der immer da war"],
  ar: ["يومًا معك", "عطلة أسبوع لا تُنسى", "صورة احتفظنا بها", "شخص كان دائمًا هنا"],
  hi: ["दिन तुम्हारे साथ", "यादगार वीकेंड", "सहेजी हुई तस्वीरें", "इंसान जो हमेशा साथ रहा"],
  zh: ["天，有你相伴", "个难忘的周末", "张珍藏的照片", "个一直都在的人"],
  ja: ["日、一緒に過ごした日々", "回の思い出の週末", "枚の残した写真", "人、いつもそばにいた人"],
  ko: ["일, 너와 함께한 날", "번의 즐거운 주말", "장의 간직한 사진", "명, 늘 곁에 있던 사람"],
};

/** "1.204" and "1,204" are the same number, written the way of the reader. */
export const sampleNumbers = (locale: Locale) => VALUES.map((value, index) => ({ value: value === "1.204" ? (1204).toLocaleString(locale === "ar" ? "ar-u-nu-latn" : locale) : value, label: LABELS[locale][index] ?? "" }));
