import type { Locale } from "./locales";

/** T-089: emails that people have to ask for, and the page that stops them. {t} is the title of a page, {d} a day without its year. */
export type ContactTexts = Record<"draft" | "again" | "birthday", { subject: string; intro: string; action: string }> & { why: string; stop: string; stopPage: { title: string; intro: string; button: string; done: string } };

const TEXTS: Record<Locale, ContactTexts> = {
  en: {
    draft: { subject: "{t} is almost ready", intro: "You started \"{t}\" but have not published it yet. Everything you entered is saved, so you can carry on where you stopped.", action: "Continue the page" },
    again: { subject: "One month until {d}", intro: "On {d} it is time to celebrate \"{t}\" again. A new page takes a few minutes, and your guests get it as a link.", action: "Make a new page" },
    birthday: { subject: "Happy birthday!", intro: "The whole team at Wrenletters wishes you a wonderful day and a good year ahead.", action: "Open Wrenletters" },
    why: "You get this email because you asked for tips and reminders.",
    stop: "Stop these emails",
    stopPage: { title: "Stop tips and reminders?", intro: "We will still email you about your payments, your pages and your account.", button: "Stop these emails", done: "Done. You will not get tips and reminders any more." },
  },
  id: {
    draft: { subject: "{t} hampir siap", intro: "Anda sudah mulai membuat \"{t}\", tetapi belum menerbitkannya. Semua isian tersimpan, jadi Anda bisa melanjutkan dari bagian terakhir.", action: "Lanjutkan halaman" },
    again: { subject: "Sebulan lagi {d}", intro: "Pada {d} saatnya merayakan \"{t}\" lagi. Halaman baru selesai dalam beberapa menit, dan tamu menerimanya lewat link.", action: "Buat halaman baru" },
    birthday: { subject: "Selamat ulang tahun!", intro: "Kami di Wrenletters mendoakan hari yang menyenangkan dan tahun yang baik untuk Anda.", action: "Buka Wrenletters" },
    why: "Anda menerima email ini karena meminta tips dan pengingat.",
    stop: "Berhenti menerima",
    stopPage: { title: "Berhenti menerima tips dan pengingat?", intro: "Email tentang pembayaran, halaman, dan akun Anda tetap kami kirim.", button: "Berhenti menerima", done: "Selesai. Anda tidak akan menerima tips dan pengingat lagi." },
  },
  ms: {
    draft: { subject: "{t} hampir siap", intro: "Anda sudah mula membuat \"{t}\" tetapi belum menerbitkannya. Semua maklumat disimpan, jadi anda boleh menyambung dari tempat anda berhenti.", action: "Sambung halaman" },
    again: { subject: "Sebulan lagi {d}", intro: "Pada {d} tibalah masa meraikan \"{t}\" sekali lagi. Halaman baharu siap dalam beberapa minit, dan tetamu menerimanya sebagai pautan.", action: "Buat halaman baharu" },
    birthday: { subject: "Selamat hari jadi!", intro: "Kami di Wrenletters mendoakan hari yang indah dan tahun yang baik untuk anda.", action: "Buka Wrenletters" },
    why: "Anda menerima e-mel ini kerana meminta tip dan peringatan.",
    stop: "Berhenti menerima",
    stopPage: { title: "Berhenti menerima tip dan peringatan?", intro: "E-mel tentang bayaran, halaman dan akaun anda tetap kami hantar.", button: "Berhenti menerima", done: "Selesai. Anda tidak akan menerima tip dan peringatan lagi." },
  },
  es: {
    draft: { subject: "{t} está casi lista", intro: "Empezaste «{t}» pero aún no la has publicado. Todo lo que escribiste está guardado y puedes seguir donde lo dejaste.", action: "Continuar la página" },
    again: { subject: "Falta un mes para el {d}", intro: "El {d} toca volver a celebrar «{t}». Una página nueva lleva unos minutos y tus invitados la reciben como enlace.", action: "Crear una página nueva" },
    birthday: { subject: "¡Feliz cumpleaños!", intro: "Todo el equipo de Wrenletters te desea un día maravilloso y un buen año.", action: "Abrir Wrenletters" },
    why: "Recibes este correo porque pediste consejos y recordatorios.",
    stop: "No recibir más",
    stopPage: { title: "¿Dejar de recibir consejos y recordatorios?", intro: "Seguiremos escribiéndote sobre tus pagos, tus páginas y tu cuenta.", button: "No recibir más", done: "Listo. Ya no recibirás consejos ni recordatorios." },
  },
  pt: {
    draft: { subject: "{t} está quase pronta", intro: "Você começou \"{t}\", mas ainda não publicou. Tudo o que você escreveu está salvo e você pode continuar de onde parou.", action: "Continuar a página" },
    again: { subject: "Falta um mês para {d}", intro: "Em {d} é hora de comemorar \"{t}\" de novo. Uma nova página leva poucos minutos e os convidados a recebem por link.", action: "Criar uma nova página" },
    birthday: { subject: "Feliz aniversário!", intro: "Toda a equipe da Wrenletters deseja a você um dia maravilhoso e um ótimo ano.", action: "Abrir a Wrenletters" },
    why: "Você recebe este e-mail porque pediu dicas e lembretes.",
    stop: "Parar de receber",
    stopPage: { title: "Parar de receber dicas e lembretes?", intro: "Continuaremos escrevendo sobre seus pagamentos, suas páginas e sua conta.", button: "Parar de receber", done: "Pronto. Você não receberá mais dicas e lembretes." },
  },
  fr: {
    draft: { subject: "{t} est presque prête", intro: "Vous avez commencé « {t} » sans la publier. Tout ce que vous avez saisi est enregistré, vous pouvez reprendre où vous en étiez.", action: "Continuer la page" },
    again: { subject: "Plus qu'un mois avant le {d}", intro: "Le {d}, il sera temps de fêter à nouveau « {t} ». Une nouvelle page prend quelques minutes et vos invités la reçoivent par lien.", action: "Créer une nouvelle page" },
    birthday: { subject: "Joyeux anniversaire !", intro: "Toute l'équipe de Wrenletters vous souhaite une belle journée et une bonne année à venir.", action: "Ouvrir Wrenletters" },
    why: "Vous recevez cet e-mail parce que vous avez demandé des conseils et des rappels.",
    stop: "Ne plus recevoir",
    stopPage: { title: "Ne plus recevoir de conseils ni de rappels ?", intro: "Nous vous écrirons toujours au sujet de vos paiements, de vos pages et de votre compte.", button: "Ne plus recevoir", done: "C'est fait. Vous ne recevrez plus de conseils ni de rappels." },
  },
  de: {
    draft: { subject: "{t} ist fast fertig", intro: "Sie haben „{t}“ begonnen, aber noch nicht veröffentlicht. Alles ist gespeichert, Sie können dort weitermachen, wo Sie aufgehört haben.", action: "Seite fortsetzen" },
    again: { subject: "Noch ein Monat bis zum {d}", intro: "Am {d} wird „{t}“ wieder gefeiert. Eine neue Seite dauert nur ein paar Minuten, und Ihre Gäste bekommen sie als Link.", action: "Neue Seite erstellen" },
    birthday: { subject: "Alles Gute zum Geburtstag!", intro: "Das ganze Team von Wrenletters wünscht Ihnen einen schönen Tag und ein gutes neues Lebensjahr.", action: "Wrenletters öffnen" },
    why: "Sie erhalten diese E-Mail, weil Sie Tipps und Erinnerungen wollten.",
    stop: "Nicht mehr erhalten",
    stopPage: { title: "Keine Tipps und Erinnerungen mehr?", intro: "Über Zahlungen, Ihre Seiten und Ihr Konto schreiben wir Ihnen weiterhin.", button: "Nicht mehr erhalten", done: "Erledigt. Sie erhalten keine Tipps und Erinnerungen mehr." },
  },
  ar: {
    draft: { subject: "{t} على وشك الاكتمال", intro: "بدأت إعداد «{t}» ولم تنشرها بعد. كل ما أدخلته محفوظ، ويمكنك المتابعة من حيث توقفت.", action: "متابعة الصفحة" },
    again: { subject: "بقي شهر على {d}", intro: "في {d} يحين موعد الاحتفال بـ«{t}» من جديد. إعداد صفحة جديدة يستغرق دقائق، وتصل إلى ضيوفك كرابط.", action: "إنشاء صفحة جديدة" },
    birthday: { subject: "عيد ميلاد سعيد!", intro: "فريق Wrenletters يتمنى لك يومًا رائعًا وعامًا طيبًا.", action: "فتح Wrenletters" },
    why: "وصلتك هذه الرسالة لأنك طلبت النصائح والتذكيرات.",
    stop: "إيقاف هذه الرسائل",
    stopPage: { title: "هل تريد إيقاف النصائح والتذكيرات؟", intro: "سنواصل مراسلتك بشأن مدفوعاتك وصفحاتك وحسابك.", button: "إيقاف هذه الرسائل", done: "تم. لن تصلك النصائح والتذكيرات بعد الآن." },
  },
  hi: {
    draft: { subject: "{t} लगभग तैयार है", intro: "आपने \"{t}\" शुरू किया था, पर अभी प्रकाशित नहीं किया। आपका लिखा सब सहेजा हुआ है, जहाँ छोड़ा था वहीं से आगे बढ़ें।", action: "पेज जारी रखें" },
    again: { subject: "{d} में एक महीना बाकी", intro: "{d} को \"{t}\" फिर मनाने का समय है। नया पेज कुछ मिनट में बन जाता है और मेहमानों को लिंक के रूप में मिलता है।", action: "नया पेज बनाएँ" },
    birthday: { subject: "जन्मदिन की शुभकामनाएँ!", intro: "Wrenletters की पूरी टीम आपको शानदार दिन और अच्छे साल की शुभकामनाएँ देती है।", action: "Wrenletters खोलें" },
    why: "यह ईमेल आपको इसलिए मिला क्योंकि आपने सुझाव और रिमाइंडर माँगे थे।",
    stop: "ये ईमेल बंद करें",
    stopPage: { title: "सुझाव और रिमाइंडर बंद करें?", intro: "भुगतान, पेज और खाते से जुड़े ईमेल फिर भी मिलते रहेंगे।", button: "ये ईमेल बंद करें", done: "हो गया। अब आपको सुझाव और रिमाइंडर नहीं मिलेंगे।" },
  },
  zh: {
    draft: { subject: "“{t}”就快完成了", intro: "您已开始制作“{t}”，但尚未发布。所有内容都已保存，可以接着上次继续。", action: "继续制作" },
    again: { subject: "距离{d}还有一个月", intro: "{d}又到了庆祝“{t}”的日子。几分钟就能做好新页面，宾客通过链接收到。", action: "制作新页面" },
    birthday: { subject: "生日快乐！", intro: "Wrenletters 全体成员祝您今天愉快，新的一岁一切顺利。", action: "打开 Wrenletters" },
    why: "您收到这封邮件，是因为您订阅了技巧和提醒。",
    stop: "不再接收",
    stopPage: { title: "不再接收技巧和提醒？", intro: "有关付款、页面和账户的邮件仍会照常发送。", button: "不再接收", done: "已完成。您不会再收到技巧和提醒。" },
  },
  ja: {
    draft: { subject: "「{t}」はもうすぐ完成です", intro: "「{t}」の作成を始めましたが、まだ公開されていません。入力した内容は保存されているので、続きから進められます。", action: "続きを作る" },
    again: { subject: "{d}まであと1か月", intro: "{d}は「{t}」をまたお祝いする日です。新しいページは数分で作れて、ゲストにはリンクで届きます。", action: "新しいページを作る" },
    birthday: { subject: "お誕生日おめでとうございます", intro: "Wrenletters 一同、すてきな一日とよい一年をお祈りしています。", action: "Wrenletters を開く" },
    why: "ヒントとお知らせを希望された方にお送りしています。",
    stop: "配信を止める",
    stopPage: { title: "ヒントとお知らせの配信を止めますか？", intro: "お支払い、ページ、アカウントに関するメールは引き続きお送りします。", button: "配信を止める", done: "完了しました。今後、ヒントとお知らせは届きません。" },
  },
  ko: {
    draft: { subject: "{t} 페이지가 거의 완성되었습니다", intro: "\"{t}\" 페이지를 시작했지만 아직 게시하지 않으셨습니다. 입력한 내용은 모두 저장되어 있으니 이어서 진행하세요.", action: "페이지 이어서 만들기" },
    again: { subject: "{d}까지 한 달 남았습니다", intro: "{d}에 \"{t}\"을(를) 다시 축하할 때입니다. 새 페이지는 몇 분이면 만들 수 있고, 손님은 링크로 받습니다.", action: "새 페이지 만들기" },
    birthday: { subject: "생일을 축하합니다!", intro: "Wrenletters 팀 모두가 멋진 하루와 좋은 한 해를 기원합니다.", action: "Wrenletters 열기" },
    why: "팁과 알림을 신청하셔서 보내 드리는 이메일입니다.",
    stop: "그만 받기",
    stopPage: { title: "팁과 알림을 그만 받을까요?", intro: "결제, 페이지, 계정에 관한 이메일은 계속 보내 드립니다.", button: "그만 받기", done: "완료되었습니다. 이제 팁과 알림을 보내지 않습니다." },
  },
};

export const contactTexts = (locale: Locale): ContactTexts => TEXTS[locale];
