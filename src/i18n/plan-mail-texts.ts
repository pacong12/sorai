import type { Locale } from "./locales";

/** T-122: the email before a payment of a wedding plan is due. {d} is the day. */
type PlanMailTexts = { subject: string; intro: string; vendor: string; purpose: string; amount: string; action: string; stop: string };

const TEXTS: Record<Locale, PlanMailTexts> = {
  en: { subject: "Payment due on {d}", intro: "A payment in your wedding plan is due on {d}.", vendor: "Vendor", purpose: "For", amount: "Amount", action: "Open the plan", stop: "Already paid? Mark it as paid in the plan. You can turn these emails off in the settings of the plan." },
  id: { subject: "Pembayaran jatuh tempo {d}", intro: "Ada pembayaran di rencana pernikahan Anda yang jatuh tempo pada {d}.", vendor: "Vendor", purpose: "Untuk", amount: "Jumlah", action: "Buka rencana", stop: "Sudah dibayar? Tandai lunas di rencana. Email ini bisa dimatikan di pengaturan rencana." },
  ms: { subject: "Bayaran perlu dibuat pada {d}", intro: "Satu bayaran dalam pelan perkahwinan anda perlu dibuat pada {d}.", vendor: "Vendor", purpose: "Untuk", amount: "Jumlah", action: "Buka pelan", stop: "Sudah dibayar? Tandakan dalam pelan. E-mel ini boleh dimatikan dalam tetapan pelan." },
  es: { subject: "Pago previsto para el {d}", intro: "Un pago de tu plan de boda vence el {d}.", vendor: "Proveedor", purpose: "Concepto", amount: "Importe", action: "Abrir el plan", stop: "¿Ya está pagado? Márcalo en el plan. Puedes desactivar estos correos en los ajustes del plan." },
  pt: { subject: "Pagamento com vencimento em {d}", intro: "Um pagamento do seu plano de casamento vence em {d}.", vendor: "Fornecedor", purpose: "Referente a", amount: "Valor", action: "Abrir o plano", stop: "Já pagou? Marque no plano. Você pode desativar estes e-mails nas configurações do plano." },
  fr: { subject: "Paiement à régler le {d}", intro: "Un paiement de votre projet de mariage est à régler le {d}.", vendor: "Prestataire", purpose: "Objet", amount: "Montant", action: "Ouvrir le projet", stop: "Déjà payé ? Indiquez-le dans le projet. Ces e-mails se désactivent dans ses réglages." },
  de: { subject: "Zahlung fällig am {d}", intro: "Eine Zahlung in Ihrem Hochzeitsplan ist am {d} fällig.", vendor: "Dienstleister", purpose: "Wofür", amount: "Betrag", action: "Plan öffnen", stop: "Schon bezahlt? Markieren Sie es im Plan. Diese E-Mails lassen sich in den Einstellungen des Plans abschalten." },
  ar: { subject: "دفعة مستحقة في {d}", intro: "في خطة زفافك دفعة مستحقة في {d}.", vendor: "المورد", purpose: "الغرض", amount: "المبلغ", action: "فتح الخطة", stop: "هل دُفعت؟ ضع عليها علامة مدفوع في الخطة. يمكنك إيقاف هذه الرسائل من إعدادات الخطة." },
  hi: { subject: "{d} को भुगतान करना है", intro: "आपकी शादी की योजना का एक भुगतान {d} को देय है।", vendor: "वेंडर", purpose: "किस लिए", amount: "राशि", action: "योजना खोलें", stop: "चुका दिया? योजना में इसे चुकाया हुआ मानें। ये ईमेल योजना की सेटिंग में बंद किए जा सकते हैं।" },
  zh: { subject: "{d} 有一笔付款到期", intro: "您的婚礼计划中有一笔付款将于 {d} 到期。", vendor: "商家", purpose: "用途", amount: "金额", action: "打开计划", stop: "已经付款？请在计划中标记为已付。您可以在计划设置中关闭这些邮件。" },
  ja: { subject: "{d}が支払期限です", intro: "結婚準備プランの支払いが{d}に期限を迎えます。", vendor: "業者", purpose: "内容", amount: "金額", action: "プランを開く", stop: "お支払い済みの場合は、プランで支払い済みにしてください。このメールはプランの設定で停止できます。" },
  ko: { subject: "{d} 결제 예정", intro: "웨딩 계획의 결제 예정일이 {d}입니다.", vendor: "업체", purpose: "내용", amount: "금액", action: "계획 열기", stop: "이미 지불하셨나요? 계획에서 지불 완료로 표시하세요. 이 이메일은 계획 설정에서 끌 수 있습니다." },
};

export const planMailTexts = (locale: Locale): PlanMailTexts => TEXTS[locale];
