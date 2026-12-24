import type { PageKind } from "./occasions";

export type ShareTextInput = {
  kind: PageKind;
  occasionLabel: string;
  recipientName: string;
  hostNames: string;
  link: string;
};

export function buildShareText(input: ShareTextInput): string {
  if (input.kind === "card") {
    return [
      `Untuk ${input.recipientName},`,
      "",
      `Ada ucapan ${input.occasionLabel} untukmu dari ${input.hostNames}:`,
      input.link,
    ].join("\n");
  }
  return [
    `Kepada Yth. ${input.recipientName}`,
    "",
    `Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di acara ${input.occasionLabel.toLowerCase()} kami.`,
    "",
    "Info lengkap dan konfirmasi kehadiran:",
    input.link,
    "",
    "Merupakan suatu kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.",
    "",
    `Hormat kami,\n${input.hostNames}`,
  ].join("\n");
}

export function whatsappUrl(phone: string | null, text: string): string {
  const base = phone ? `https://wa.me/${phone}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(text)}`;
}
