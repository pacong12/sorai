import type { PageKind } from "../domain/occasions";
import type { Locale } from "./locales";

/** Words people type into a search engine, for page titles and descriptions. `price` is a finished phrase such as "From Rp35,000". */
export type SearchTexts = { home: string; catalog: Record<PageKind, (occasion: string) => string>; about: Record<PageKind, (price: string) => string> };

const SEARCH_TEXTS: Record<Locale, SearchTexts> = {
  id: {
    home: "Undangan digital & kartu ucapan online",
    catalog: { invitation: (occasion) => `Template undangan digital ${occasion.toLowerCase()}`, card: (occasion) => `Kartu ucapan digital: ${occasion}` },
    about: {
      invitation: (price) => `Undangan digital dengan link personal untuk setiap tamu, RSVP, dan ucapan. ${price}, sekali bayar.`,
      card: (price) => `Kartu ucapan digital dengan link personal untuk setiap penerima, foto, dan musik. ${price}, sekali bayar.`,
    },
  },
  en: {
    home: "Digital invitations & online greeting cards",
    catalog: { invitation: (occasion) => `${occasion} digital invitation templates`, card: (occasion) => `Digital greeting cards: ${occasion}` },
    about: {
      invitation: (price) => `Digital invitations with a personal link for every guest, RSVP and wishes. ${price}, one-time payment.`,
      card: (price) => `Digital greeting cards with a personal link for every recipient, photos and music. ${price}, one-time payment.`,
    },
  },
  ms: {
    home: "Kad jemputan digital & kad ucapan dalam talian",
    catalog: { invitation: (occasion) => `Templat kad jemputan digital: ${occasion}`, card: (occasion) => `Kad ucapan digital: ${occasion}` },
    about: {
      invitation: (price) => `Kad jemputan digital dengan pautan peribadi untuk setiap tetamu, RSVP dan ucapan. ${price}, bayar sekali.`,
      card: (price) => `Kad ucapan digital dengan pautan peribadi untuk setiap penerima, foto dan muzik. ${price}, bayar sekali.`,
    },
  },
  es: {
    home: "Invitaciones digitales y tarjetas de felicitación online",
    catalog: { invitation: (occasion) => `Plantillas de invitación digital: ${occasion}`, card: (occasion) => `Tarjetas de felicitación digitales: ${occasion}` },
    about: {
      invitation: (price) => `Invitaciones digitales con un enlace personal para cada invitado, confirmación de asistencia y mensajes. ${price}, pago único.`,
      card: (price) => `Tarjetas de felicitación digitales con un enlace personal para cada destinatario, fotos y música. ${price}, pago único.`,
    },
  },
  pt: {
    home: "Convites digitais e cartões de felicitações online",
    catalog: { invitation: (occasion) => `Modelos de convite digital: ${occasion}`, card: (occasion) => `Cartões de felicitações digitais: ${occasion}` },
    about: {
      invitation: (price) => `Convites digitais com um link pessoal para cada convidado, confirmação de presença e mensagens. ${price}, pagamento único.`,
      card: (price) => `Cartões digitais com um link pessoal para cada destinatário, fotos e música. ${price}, pagamento único.`,
    },
  },
  fr: {
    home: "Invitations numériques et cartes de vœux en ligne",
    catalog: { invitation: (occasion) => `Modèles d’invitation numérique : ${occasion}`, card: (occasion) => `Cartes de vœux numériques : ${occasion}` },
    about: {
      invitation: (price) => `Invitations numériques avec un lien personnel pour chaque invité, réponses et messages. ${price}, paiement unique.`,
      card: (price) => `Cartes de vœux numériques avec un lien personnel pour chaque destinataire, photos et musique. ${price}, paiement unique.`,
    },
  },
  de: {
    home: "Digitale Einladungen & Online-Grußkarten",
    catalog: { invitation: (occasion) => `Vorlagen für digitale Einladungen: ${occasion}`, card: (occasion) => `Digitale Grußkarten: ${occasion}` },
    about: {
      invitation: (price) => `Digitale Einladungen mit persönlichem Link für jeden Gast, Zusagen und Glückwünschen. ${price}, einmalige Zahlung.`,
      card: (price) => `Digitale Grußkarten mit persönlichem Link für jeden Empfänger, Fotos und Musik. ${price}, einmalige Zahlung.`,
    },
  },
  ar: {
    home: "دعوات رقمية وبطاقات تهنئة عبر الإنترنت",
    catalog: { invitation: (occasion) => `قوالب دعوات رقمية: ${occasion}`, card: (occasion) => `بطاقات تهنئة رقمية: ${occasion}` },
    about: {
      invitation: (price) => `دعوات رقمية برابط شخصي لكل ضيف، مع تأكيد الحضور ورسائل التهنئة. ${price}، دفعة واحدة.`,
      card: (price) => `بطاقات تهنئة رقمية برابط شخصي لكل مستلم، مع الصور والموسيقى. ${price}، دفعة واحدة.`,
    },
  },
  hi: {
    home: "डिजिटल निमंत्रण और ऑनलाइन शुभकामना कार्ड",
    catalog: { invitation: (occasion) => `डिजिटल निमंत्रण टेम्पलेट: ${occasion}`, card: (occasion) => `डिजिटल शुभकामना कार्ड: ${occasion}` },
    about: {
      invitation: (price) => `हर मेहमान के लिए निजी लिंक, RSVP और शुभकामनाओं वाले डिजिटल निमंत्रण। ${price}, एक बार भुगतान।`,
      card: (price) => `हर पाने वाले के लिए निजी लिंक, फ़ोटो और संगीत वाले डिजिटल शुभकामना कार्ड। ${price}, एक बार भुगतान।`,
    },
  },
  zh: {
    home: "电子请柬与在线贺卡",
    catalog: { invitation: (occasion) => `电子请柬模板：${occasion}`, card: (occasion) => `电子贺卡：${occasion}` },
    about: {
      invitation: (price) => `电子请柬，每位宾客都有专属链接，可回复出席并留下祝福。${price}，一次性付费。`,
      card: (price) => `电子贺卡，每位收件人都有专属链接，可添加照片和音乐。${price}，一次性付费。`,
    },
  },
  ja: {
    home: "デジタル招待状とオンライングリーティングカード",
    catalog: { invitation: (occasion) => `デジタル招待状テンプレート：${occasion}`, card: (occasion) => `デジタルグリーティングカード：${occasion}` },
    about: {
      invitation: (price) => `ゲスト一人ひとりの専用リンク、出欠確認、お祝いメッセージに対応したデジタル招待状。${price}、買い切り。`,
      card: (price) => `受け取る人ごとの専用リンク、写真、音楽に対応したデジタルグリーティングカード。${price}、買い切り。`,
    },
  },
  ko: {
    home: "모바일 초대장과 온라인 축하 카드",
    catalog: { invitation: (occasion) => `모바일 초대장 템플릿: ${occasion}`, card: (occasion) => `모바일 축하 카드: ${occasion}` },
    about: {
      invitation: (price) => `손님마다 개인 링크를 보내고 참석 여부와 축하 메시지를 받는 모바일 초대장. ${price}, 한 번만 결제.`,
      card: (price) => `받는 사람마다 개인 링크를 보내고 사진과 음악을 담는 모바일 축하 카드. ${price}, 한 번만 결제.`,
    },
  },
};

export const searchTexts = (locale: Locale): SearchTexts => SEARCH_TEXTS[locale];
