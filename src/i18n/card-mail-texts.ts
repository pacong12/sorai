import type { Locale } from "./locales";

/** T-097: the email that brings a card to someone without an account, in the language of the card. */
export type CardMailTexts = { from: (sender: string) => string; fromSomeone: string; intro: string; action: string; about: (support: string) => string };

const TEXTS: Record<Locale, CardMailTexts> = {
  en: {
    from: (sender) => `${sender} sent you a card`,
    fromSomeone: "Someone sent you a card",
    intro: "Your card has just opened. It was made for you.",
    action: "Open the card",
    about: (support) => `You get this one email because the sender gave us your address. We do not use it for anything else. If you think it was a mistake, write to ${support}.`,
  },
  id: {
    from: (sender) => `${sender} mengirim kartu untuk Anda`,
    fromSomeone: "Ada kartu untuk Anda",
    intro: "Kartu Anda baru saja terbuka. Kartu ini dibuat khusus untuk Anda.",
    action: "Buka kartu",
    about: (support) => `Email ini dikirim sekali saja karena pengirim kartu memberikan alamat Anda. Alamat itu tidak kami pakai untuk hal lain. Kalau ini keliru, tulis ke ${support}.`,
  },
  ms: {
    from: (sender) => `${sender} menghantar kad untuk anda`,
    fromSomeone: "Ada kad untuk anda",
    intro: "Kad anda baru sahaja dibuka. Kad ini dibuat khas untuk anda.",
    action: "Buka kad",
    about: (support) => `E-mel ini dihantar sekali sahaja kerana penghantar kad memberikan alamat anda. Kami tidak menggunakannya untuk perkara lain. Jika ini satu kesilapan, tulis kepada ${support}.`,
  },
  es: {
    from: (sender) => `${sender} te envió una tarjeta`,
    fromSomeone: "Alguien te envió una tarjeta",
    intro: "Tu tarjeta se acaba de abrir. La hicieron para ti.",
    action: "Abrir la tarjeta",
    about: (support) => `Recibes este único correo porque quien envía la tarjeta nos dio tu dirección. No la usamos para nada más. Si crees que es un error, escribe a ${support}.`,
  },
  pt: {
    from: (sender) => `${sender} enviou um cartão para você`,
    fromSomeone: "Alguém enviou um cartão para você",
    intro: "Seu cartão acabou de abrir. Ele foi feito para você.",
    action: "Abrir o cartão",
    about: (support) => `Você recebe este único e-mail porque quem enviou o cartão nos deu seu endereço. Não o usamos para mais nada. Se acha que foi engano, escreva para ${support}.`,
  },
  fr: {
    from: (sender) => `${sender} vous a envoyé une carte`,
    fromSomeone: "Quelqu’un vous a envoyé une carte",
    intro: "Votre carte vient de s’ouvrir. Elle a été faite pour vous.",
    action: "Ouvrir la carte",
    about: (support) => `Vous recevez cet unique e-mail parce que l’expéditeur de la carte nous a donné votre adresse. Nous ne l’utilisons pour rien d’autre. S’il s’agit d’une erreur, écrivez à ${support}.`,
  },
  de: {
    from: (sender) => `${sender} hat dir eine Karte geschickt`,
    fromSomeone: "Jemand hat dir eine Karte geschickt",
    intro: "Deine Karte hat sich gerade geöffnet. Sie wurde für dich gemacht.",
    action: "Karte öffnen",
    about: (support) => `Du bekommst diese eine E-Mail, weil uns die Person, von der die Karte kommt, deine Adresse gegeben hat. Wir nutzen sie für nichts anderes. Falls das ein Irrtum ist, schreib an ${support}.`,
  },
  ar: {
    from: (sender) => `بطاقة لك من ${sender}`,
    fromSomeone: "وصلتك بطاقة",
    intro: "فُتحت بطاقتك للتو، وقد أُعدّت خصيصًا لك.",
    action: "افتح البطاقة",
    about: (support) => `تصلك هذه الرسالة مرة واحدة لأن مرسل البطاقة أعطانا عنوانك. لا نستخدمه لأي غرض آخر. إن كان ذلك خطأ فاكتب إلى ${support}.`,
  },
  hi: {
    from: (sender) => `${sender} ने आपको एक कार्ड भेजा है`,
    fromSomeone: "आपके लिए एक कार्ड आया है",
    intro: "आपका कार्ड अभी-अभी खुला है। यह आपके लिए बनाया गया है।",
    action: "कार्ड खोलें",
    about: (support) => `यह ईमेल केवल एक बार भेजा गया है, क्योंकि कार्ड भेजने वाले ने हमें आपका पता दिया था। हम इसका कोई और उपयोग नहीं करते। अगर यह गलती से आया है, तो ${support} पर लिखें।`,
  },
  zh: {
    from: (sender) => `${sender} 给您寄来一张贺卡`,
    fromSomeone: "有人给您寄来一张贺卡",
    intro: "您的贺卡刚刚打开，这是专门为您制作的。",
    action: "打开贺卡",
    about: (support) => `贺卡的寄件人向我们提供了您的邮箱，因此您会收到这一封邮件。我们不会将它用于其他用途。如果这是误发，请写信至 ${support}。`,
  },
  ja: {
    from: (sender) => `${sender} さんからカードが届きました`,
    fromSomeone: "カードが届きました",
    intro: "あなたのために作られたカードが、いま開きました。",
    action: "カードを開く",
    about: (support) => `このメールは、カードの送り主があなたのアドレスを入力したため、一度だけお送りしています。ほかの目的には使いません。心当たりがない場合は ${support} までご連絡ください。`,
  },
  ko: {
    from: (sender) => `${sender} 님이 카드를 보냈습니다`,
    fromSomeone: "카드가 도착했습니다",
    intro: "당신을 위해 만든 카드가 방금 열렸습니다.",
    action: "카드 열기",
    about: (support) => `카드를 보낸 분이 이메일 주소를 알려 주어 이 메일을 한 번만 보내 드립니다. 다른 용도로는 사용하지 않습니다. 잘못 받으셨다면 ${support}(으)로 알려 주세요.`,
  },
};

export const cardMailTexts = (locale: Locale): CardMailTexts => TEXTS[locale];
