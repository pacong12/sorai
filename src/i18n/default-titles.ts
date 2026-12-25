import type { Occasion } from "../domain/occasions";
import type { Locale } from "./locales";

/** The title a new page starts with, in the language of the page. Order of every list: the keys of ORDER. */
const ORDER = ["wedding", "birthday", "aqiqah", "khitanan", "syukuran", "graduation", "gathering", "anniversary", "eid_fitr", "christmas", "lunar_new_year", "new_year", "thank_you", "congratulations", "birthday_card"] as const satisfies readonly Occasion[];

type OneEach<List extends readonly unknown[]> = { readonly [Index in keyof List]: string };
type Titles = OneEach<typeof ORDER>;

const TITLES: Record<Locale, Titles> = {
  id: ["The Wedding of", "Undangan Ulang Tahun", "Tasyakuran Aqiqah", "Tasyakuran Khitanan", "Undangan Syukuran", "Syukuran Wisuda", "Undangan Gathering", "Perayaan Anniversary", "Selamat Hari Raya Idulfitri", "Selamat Hari Natal", "Selamat Tahun Baru Imlek", "Selamat Tahun Baru", "Terima Kasih", "Selamat!", "Selamat Ulang Tahun"],
  en: ["The Wedding of", "Birthday Party", "Aqiqah Celebration", "Khitan Celebration", "Thanksgiving Gathering", "Graduation Party", "You’re Invited", "Anniversary Celebration", "Eid Mubarak", "Merry Christmas", "Happy Lunar New Year", "Happy New Year", "Thank You", "Congratulations!", "Happy Birthday"],
  ms: ["Majlis Perkahwinan", "Majlis Hari Jadi", "Majlis Aqiqah", "Majlis Berkhatan", "Majlis Kesyukuran", "Majlis Graduasi", "Jemputan Majlis", "Sambutan Ulang Tahun Perkahwinan", "Selamat Hari Raya Aidilfitri", "Selamat Hari Krismas", "Selamat Tahun Baru Cina", "Selamat Tahun Baru", "Terima Kasih", "Tahniah!", "Selamat Hari Jadi"],
  es: ["Nuestra boda", "Fiesta de cumpleaños", "Celebración de la aqiqah", "Celebración del jitán", "Celebración de agradecimiento", "Fiesta de graduación", "Estás invitado", "Celebración de aniversario", "Eid Mubarak", "Feliz Navidad", "Feliz Año Nuevo Lunar", "Feliz Año Nuevo", "Gracias", "¡Felicidades!", "Feliz cumpleaños"],
  pt: ["Nosso casamento", "Festa de aniversário", "Celebração da aqiqah", "Celebração do khitan", "Celebração de gratidão", "Festa de formatura", "Convite especial", "Celebração de bodas", "Eid Mubarak", "Feliz Natal", "Feliz Ano-Novo Lunar", "Feliz Ano-Novo", "Obrigado", "Parabéns!", "Feliz aniversário"],
  fr: ["Notre mariage", "Fête d’anniversaire", "Célébration de l’aqiqah", "Célébration du khitan", "Fête de remerciement", "Fête de remise de diplôme", "Vous êtes invités", "Anniversaire de mariage", "Aïd Moubarak", "Joyeux Noël", "Bonne année lunaire", "Bonne année", "Merci", "Félicitations !", "Joyeux anniversaire"],
  de: ["Unsere Hochzeit", "Geburtstagsfeier", "Aqiqah-Feier", "Beschneidungsfeier", "Dankesfeier", "Abschlussfeier", "Herzliche Einladung", "Jubiläumsfeier", "Eid Mubarak", "Frohe Weihnachten", "Frohes neues Mondjahr", "Frohes neues Jahr", "Danke", "Herzlichen Glückwunsch!", "Alles Gute zum Geburtstag"],
  ar: ["حفل زفاف", "حفل عيد ميلاد", "حفل عقيقة", "حفل ختان", "حفل شكر", "حفل تخرّج", "دعوة خاصة", "الاحتفال بذكرى الزواج", "عيد مبارك", "عيد ميلاد مجيد", "سنة قمرية جديدة سعيدة", "سنة جديدة سعيدة", "شكرًا جزيلًا", "مبارك!", "عيد ميلاد سعيد"],
  hi: ["शुभ विवाह", "जन्मदिन की पार्टी", "अक़ीक़ा समारोह", "ख़तना समारोह", "आभार समारोह", "दीक्षांत समारोह की दावत", "आप आमंत्रित हैं", "सालगिरह समारोह", "ईद मुबारक", "मेरी क्रिसमस", "चंद्र नव वर्ष की शुभकामनाएँ", "नव वर्ष की शुभकामनाएँ", "धन्यवाद", "बधाई हो!", "जन्मदिन मुबारक"],
  zh: ["我们的婚礼", "生日派对", "阿格盖庆典", "割礼庆典", "感恩聚会", "毕业派对", "诚邀您参加", "周年庆典", "开斋节快乐", "圣诞快乐", "新春快乐", "新年快乐", "谢谢您", "恭喜！", "生日快乐"],
  ja: ["結婚式のご案内", "お誕生日会", "アキーカのお祝い", "割礼のお祝い", "感謝の集い", "卒業祝いの会", "ご招待", "記念日のお祝い", "イード・ムバラク", "メリークリスマス", "旧正月おめでとうございます", "あけましておめでとうございます", "ありがとうございます", "おめでとうございます！", "お誕生日おめでとうございます"],
  ko: ["저희 결혼합니다", "생일 파티", "아키카 잔치", "할례 잔치", "감사 모임", "졸업 축하 파티", "초대합니다", "기념일 축하 모임", "이드 무바라크", "메리 크리스마스", "행복한 설날 보내세요", "새해 복 많이 받으세요", "감사합니다", "축하합니다!", "생일 축하합니다"],
};

export const defaultTitle = (locale: Locale, occasion: Occasion): string => TITLES[locale][ORDER.indexOf(occasion)] ?? "";
