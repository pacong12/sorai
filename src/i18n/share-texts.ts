import { occasionSpec, type PageKind, type PersonRole } from "../domain/occasions";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./locales";
import { publicMessages } from "./public-messages";
import { starterText } from "./starter-texts";

type ShareTexts = { /** Ends the line that greets the guest. */ comma: string; details: string; card: string };

const TEXTS: Record<Locale, ShareTexts> = {
  id: { comma: ",", details: "Info lengkap dan konfirmasi kehadiran:", card: "Ada kartu untukmu:" },
  en: { comma: ",", details: "See the details and let us know if you can come:", card: "Here is a card for you:" },
  ms: { comma: ",", details: "Maklumat lanjut dan pengesahan kehadiran:", card: "Ada kad untuk anda:" },
  es: { comma: ":", details: "Consulta los detalles y confirma tu asistencia:", card: "Hay una tarjeta para ti:" },
  pt: { comma: ",", details: "Veja os detalhes e confirme sua presença:", card: "Há um cartão para você:" },
  fr: { comma: ",", details: "Retrouvez les détails et confirmez votre présence :", card: "Une carte vous attend :" },
  de: { comma: ",", details: "Alle Infos und Rückmeldung:", card: "Hier ist eine Karte für dich:" },
  ar: { comma: "،", details: "التفاصيل وتأكيد الحضور:", card: "لديك بطاقة تهنئة:" },
  hi: { comma: ",", details: "पूरी जानकारी देखें और अपने आने की पुष्टि करें:", card: "आपके लिए एक कार्ड है:" },
  zh: { comma: "：", details: "查看详情并回复是否出席：", card: "有一张贺卡送给您：" },
  ja: { comma: "", details: "詳細のご確認と出欠のご返信はこちら：", card: "あなたへのカードです：" },
  ko: { comma: "", details: "자세한 내용 확인 및 참석 여부 회신:", card: "카드를 보내드립니다:" },
};

export type ShareTextInput = {
  /** The language of the page: its guests read that one, whatever the owner's dashboard speaks. */
  locale: string;
  kind: PageKind;
  occasion: string;
  title: string;
  senderName: string;
  people: readonly { role: PersonRole; fullName: string }[];
  recipientName: string;
  link: string;
};

/** Who the message is from. A child is named only when no host is. */
function signature({ senderName, people, title }: ShareTextInput): string {
  if (senderName) return senderName;
  const adults = people.filter(({ role }) => role !== "child");
  return (adults.length > 0 ? adults : people).map(({ fullName }) => fullName).join(" & ") || title;
}

/** The WhatsApp message that carries a guest's personal link. */
export function buildShareText(input: ShareTextInput): string {
  const locale = isLocale(input.locale) ? input.locale : DEFAULT_LOCALE;
  const texts = TEXTS[locale];
  const m = publicMessages(locale);
  const formal = occasionSpec(input.occasion)?.register === "formal";
  const greeting = [formal ? m.greetingFormal : m.greetingCasual, input.recipientName, formal ? m.nameSuffixFormal : m.nameSuffixCasual].filter(Boolean).join(" ");
  const isCard = input.kind === "card";
  const lead = isCard ? input.title : starterText(locale, input.occasion).opening;
  return [`${greeting}${texts.comma}`, lead, `${isCard ? texts.card : texts.details}\n${input.link}`, signature(input)].filter(Boolean).join("\n\n");
}
