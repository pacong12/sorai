import type { Locale } from "./locales";

/** Texts of the emails to account owners, in the language they last used the dashboard in. */
export type EmailMessages = {
  hello: (name: string) => string;
  ignore: string;
  reset: { subject: string; intro: string; action: string };
  verify: { subject: string; intro: string; action: string };
  payment: { subject: (receipt: string) => string; intro: string; receipt: string; page: string; total: string; live: string; draft: string; action: string };
  published: { subject: (title: string) => string; intro: (title: string) => string; action: string };
  password: { subject: string; intro: string; warning: string; action: string };
  guestData: { subject: (title: string) => string; intro: (title: string, date: string) => string; keep: string; action: string };
};

const id: EmailMessages = {
  hello: (name) => `Halo ${name},`,
  ignore: "Abaikan email ini kalau Anda tidak memintanya.",
  reset: { subject: "Atur ulang kata sandi", intro: "Buka link ini untuk membuat kata sandi baru. Link berlaku 1 jam.", action: "Buat kata sandi baru" },
  verify: { subject: "Konfirmasi email", intro: "Buka link ini untuk mengonfirmasi email Anda. Link berlaku 24 jam.", action: "Konfirmasi email" },
  payment: { subject: (receipt) => `Pembayaran diterima, ${receipt}`, intro: "Terima kasih, pembayaran Anda sudah kami terima.", receipt: "Nomor nota", page: "Halaman", total: "Total", live: "Halaman Anda sudah terbit dan bisa dibagikan:", draft: "Halaman Anda belum terbit. Lengkapi isinya, lalu terbitkan dari dashboard.", action: "Lihat nota" },
  published: { subject: (title) => `${title} sudah terbit`, intro: (title) => `Halaman "${title}" sudah terbit. Bagikan alamat ini kepada tamu atau penerima:`, action: "Buka halaman" },
  password: { subject: "Kata sandi Anda diganti", intro: "Kata sandi akun Anda baru saja diganti.", warning: "Kalau bukan Anda yang menggantinya, segera buat kata sandi baru.", action: "Buat kata sandi baru" },
  guestData: { subject: (title) => `Data tamu ${title} akan dihapus`, intro: (title, date) => `Halaman "${title}" sudah diarsipkan. Daftar tamu, RSVP, dan ucapannya akan dihapus otomatis pada ${date}.`, keep: "Simpan dulu data yang masih Anda perlukan. Data yang sudah dihapus tidak bisa dikembalikan.", action: "Lihat data tamu" },
};

const en: EmailMessages = {
  hello: (name) => `Hello ${name},`,
  ignore: "If you did not ask for this, you can ignore this email.",
  reset: { subject: "Reset your password", intro: "Open this link to choose a new password. It works for 1 hour.", action: "Choose a new password" },
  verify: { subject: "Confirm your email", intro: "Open this link to confirm your email. It works for 24 hours.", action: "Confirm email" },
  payment: { subject: (receipt) => `Payment received, ${receipt}`, intro: "Thank you, we have received your payment.", receipt: "Receipt number", page: "Page", total: "Total", live: "Your page is published and ready to share:", draft: "Your page is not published yet. Complete it, then publish it from the dashboard.", action: "View receipt" },
  published: { subject: (title) => `${title} is published`, intro: (title) => `The page "${title}" is published. Share this address with your guests or recipients:`, action: "Open the page" },
  password: { subject: "Your password was changed", intro: "The password of your account was just changed.", warning: "If this was not you, choose a new password right away.", action: "Choose a new password" },
  guestData: { subject: (title) => `Guest data of ${title} will be deleted`, intro: (title, date) => `The page "${title}" is archived. Its guest list, RSVPs and wishes will be deleted automatically on ${date}.`, keep: "Save anything you still need before then. Deleted data cannot be restored.", action: "View guest data" },
};

const ms: EmailMessages = {
  hello: (name) => `Helo ${name},`,
  ignore: "Abaikan e-mel ini jika anda tidak memintanya.",
  reset: { subject: "Tetapkan semula kata laluan", intro: "Buka pautan ini untuk membuat kata laluan baharu. Pautan sah selama 1 jam.", action: "Buat kata laluan baharu" },
  verify: { subject: "Sahkan e-mel anda", intro: "Buka pautan ini untuk mengesahkan e-mel anda. Pautan sah selama 24 jam.", action: "Sahkan e-mel" },
  payment: { subject: (receipt) => `Bayaran diterima, ${receipt}`, intro: "Terima kasih, kami telah menerima bayaran anda.", receipt: "Nombor resit", page: "Halaman", total: "Jumlah", live: "Halaman anda sudah diterbitkan dan boleh dikongsi:", draft: "Halaman anda belum diterbitkan. Lengkapkan isinya, kemudian terbitkan dari papan pemuka.", action: "Lihat resit" },
  published: { subject: (title) => `${title} sudah diterbitkan`, intro: (title) => `Halaman "${title}" sudah diterbitkan. Kongsi alamat ini dengan tetamu atau penerima:`, action: "Buka halaman" },
  password: { subject: "Kata laluan anda telah ditukar", intro: "Kata laluan akaun anda baru sahaja ditukar.", warning: "Jika bukan anda yang menukarnya, segera buat kata laluan baharu.", action: "Buat kata laluan baharu" },
  guestData: { subject: (title) => `Data tetamu ${title} akan dipadam`, intro: (title, date) => `Halaman "${title}" telah diarkibkan. Senarai tetamu, RSVP dan ucapannya akan dipadam secara automatik pada ${date}.`, keep: "Simpan dahulu data yang masih diperlukan. Data yang dipadam tidak boleh dipulihkan.", action: "Lihat data tetamu" },
};

const es: EmailMessages = {
  hello: (name) => `Hola, ${name}:`,
  ignore: "Si no lo has solicitado, puedes ignorar este correo.",
  reset: { subject: "Restablece tu contraseña", intro: "Abre este enlace para crear una contraseña nueva. Es válido durante 1 hora.", action: "Crear contraseña nueva" },
  verify: { subject: "Confirma tu correo", intro: "Abre este enlace para confirmar tu correo. Es válido durante 24 horas.", action: "Confirmar correo" },
  payment: { subject: (receipt) => `Pago recibido, ${receipt}`, intro: "Gracias, hemos recibido tu pago.", receipt: "Número de recibo", page: "Página", total: "Total", live: "Tu página está publicada y lista para compartir:", draft: "Tu página aún no está publicada. Complétala y publícala desde el panel.", action: "Ver recibo" },
  published: { subject: (title) => `${title} ya está publicada`, intro: (title) => `La página «${title}» ya está publicada. Comparte esta dirección con tus invitados o destinatarios:`, action: "Abrir la página" },
  password: { subject: "Tu contraseña ha cambiado", intro: "La contraseña de tu cuenta se acaba de cambiar.", warning: "Si no has sido tú, crea una contraseña nueva cuanto antes.", action: "Crear contraseña nueva" },
  guestData: { subject: (title) => `Se borrarán los datos de invitados de ${title}`, intro: (title, date) => `La página «${title}» está archivada. Su lista de invitados, confirmaciones y mensajes se borrarán automáticamente el ${date}.`, keep: "Guarda antes lo que aún necesites. Los datos borrados no se pueden recuperar.", action: "Ver datos de invitados" },
};

const pt: EmailMessages = {
  hello: (name) => `Olá, ${name}!`,
  ignore: "Se você não fez este pedido, ignore este e-mail.",
  reset: { subject: "Redefina sua senha", intro: "Abra este link para criar uma nova senha. Ele vale por 1 hora.", action: "Criar nova senha" },
  verify: { subject: "Confirme seu e-mail", intro: "Abra este link para confirmar seu e-mail. Ele vale por 24 horas.", action: "Confirmar e-mail" },
  payment: { subject: (receipt) => `Pagamento recebido, ${receipt}`, intro: "Obrigado, recebemos seu pagamento.", receipt: "Número do recibo", page: "Página", total: "Total", live: "Sua página está publicada e pronta para compartilhar:", draft: "Sua página ainda não foi publicada. Complete-a e publique pelo painel.", action: "Ver recibo" },
  published: { subject: (title) => `${title} foi publicada`, intro: (title) => `A página "${title}" foi publicada. Compartilhe este endereço com seus convidados ou destinatários:`, action: "Abrir a página" },
  password: { subject: "Sua senha foi alterada", intro: "A senha da sua conta acabou de ser alterada.", warning: "Se não foi você, crie uma nova senha imediatamente.", action: "Criar nova senha" },
  guestData: { subject: (title) => `Os dados dos convidados de ${title} serão apagados`, intro: (title, date) => `A página "${title}" está arquivada. A lista de convidados, as confirmações e as mensagens serão apagadas automaticamente em ${date}.`, keep: "Salve antes o que ainda precisar. Dados apagados não podem ser recuperados.", action: "Ver dados dos convidados" },
};

const fr: EmailMessages = {
  hello: (name) => `Bonjour ${name},`,
  ignore: "Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.",
  reset: { subject: "Réinitialisez votre mot de passe", intro: "Ouvrez ce lien pour choisir un nouveau mot de passe. Il est valable 1 heure.", action: "Choisir un nouveau mot de passe" },
  verify: { subject: "Confirmez votre e-mail", intro: "Ouvrez ce lien pour confirmer votre e-mail. Il est valable 24 heures.", action: "Confirmer l’e-mail" },
  payment: { subject: (receipt) => `Paiement reçu, ${receipt}`, intro: "Merci, nous avons bien reçu votre paiement.", receipt: "Numéro de reçu", page: "Page", total: "Total", live: "Votre page est publiée et prête à être partagée :", draft: "Votre page n’est pas encore publiée. Complétez-la, puis publiez-la depuis le tableau de bord.", action: "Voir le reçu" },
  published: { subject: (title) => `${title} est en ligne`, intro: (title) => `La page « ${title} » est publiée. Partagez cette adresse avec vos invités ou destinataires :`, action: "Ouvrir la page" },
  password: { subject: "Votre mot de passe a été modifié", intro: "Le mot de passe de votre compte vient d’être modifié.", warning: "Si ce n’était pas vous, choisissez immédiatement un nouveau mot de passe.", action: "Choisir un nouveau mot de passe" },
  guestData: { subject: (title) => `Les données des invités de ${title} vont être supprimées`, intro: (title, date) => `La page « ${title} » est archivée. Sa liste d’invités, ses réponses et ses vœux seront supprimés automatiquement le ${date}.`, keep: "Enregistrez avant cette date ce dont vous avez encore besoin. Les données supprimées ne peuvent pas être récupérées.", action: "Voir les données des invités" },
};

const de: EmailMessages = {
  hello: (name) => `Hallo ${name},`,
  ignore: "Wenn Sie das nicht angefordert haben, können Sie diese E-Mail ignorieren.",
  reset: { subject: "Passwort zurücksetzen", intro: "Öffnen Sie diesen Link, um ein neues Passwort festzulegen. Er gilt 1 Stunde.", action: "Neues Passwort festlegen" },
  verify: { subject: "E-Mail bestätigen", intro: "Öffnen Sie diesen Link, um Ihre E-Mail zu bestätigen. Er gilt 24 Stunden.", action: "E-Mail bestätigen" },
  payment: { subject: (receipt) => `Zahlung erhalten, ${receipt}`, intro: "Vielen Dank, wir haben Ihre Zahlung erhalten.", receipt: "Belegnummer", page: "Seite", total: "Gesamt", live: "Ihre Seite ist veröffentlicht und kann geteilt werden:", draft: "Ihre Seite ist noch nicht veröffentlicht. Vervollständigen Sie sie und veröffentlichen Sie sie im Dashboard.", action: "Beleg ansehen" },
  published: { subject: (title) => `${title} ist veröffentlicht`, intro: (title) => `Die Seite „${title}“ ist veröffentlicht. Teilen Sie diese Adresse mit Ihren Gästen oder Empfängern:`, action: "Seite öffnen" },
  password: { subject: "Ihr Passwort wurde geändert", intro: "Das Passwort Ihres Kontos wurde gerade geändert.", warning: "Wenn Sie das nicht waren, legen Sie sofort ein neues Passwort fest.", action: "Neues Passwort festlegen" },
  guestData: { subject: (title) => `Gästedaten von ${title} werden gelöscht`, intro: (title, date) => `Die Seite „${title}“ ist archiviert. Gästeliste, Zusagen und Glückwünsche werden am ${date} automatisch gelöscht.`, keep: "Sichern Sie vorher, was Sie noch brauchen. Gelöschte Daten lassen sich nicht wiederherstellen.", action: "Gästedaten ansehen" },
};

const ar: EmailMessages = {
  hello: (name) => `مرحبًا ${name}،`,
  ignore: "إذا لم تطلب ذلك، يمكنك تجاهل هذه الرسالة.",
  reset: { subject: "إعادة تعيين كلمة المرور", intro: "افتح هذا الرابط لإنشاء كلمة مرور جديدة. الرابط صالح لمدة ساعة واحدة.", action: "إنشاء كلمة مرور جديدة" },
  verify: { subject: "تأكيد البريد الإلكتروني", intro: "افتح هذا الرابط لتأكيد بريدك الإلكتروني. الرابط صالح لمدة 24 ساعة.", action: "تأكيد البريد" },
  payment: { subject: (receipt) => `تم استلام الدفعة، ${receipt}`, intro: "شكرًا لك، لقد استلمنا دفعتك.", receipt: "رقم الإيصال", page: "الصفحة", total: "الإجمالي", live: "صفحتك منشورة وجاهزة للمشاركة:", draft: "لم تُنشر صفحتك بعد. أكمل محتواها ثم انشرها من لوحة التحكم.", action: "عرض الإيصال" },
  published: { subject: (title) => `تم نشر ${title}`, intro: (title) => `تم نشر صفحة «${title}». شارك هذا العنوان مع ضيوفك أو المستلمين:`, action: "فتح الصفحة" },
  password: { subject: "تم تغيير كلمة المرور", intro: "تم تغيير كلمة مرور حسابك للتو.", warning: "إذا لم تكن أنت من غيّرها، فأنشئ كلمة مرور جديدة فورًا.", action: "إنشاء كلمة مرور جديدة" },
  guestData: { subject: (title) => `سيتم حذف بيانات ضيوف ${title}`, intro: (title, date) => `تمت أرشفة صفحة «${title}». ستُحذف قائمة الضيوف وردود الحضور والتهاني تلقائيًا في ${date}.`, keep: "احفظ ما تحتاج إليه قبل ذلك. لا يمكن استعادة البيانات المحذوفة.", action: "عرض بيانات الضيوف" },
};

const hi: EmailMessages = {
  hello: (name) => `नमस्ते ${name},`,
  ignore: "अगर आपने यह अनुरोध नहीं किया है, तो इस ईमेल को अनदेखा करें।",
  reset: { subject: "पासवर्ड रीसेट करें", intro: "नया पासवर्ड बनाने के लिए यह लिंक खोलें। लिंक 1 घंटे तक मान्य है।", action: "नया पासवर्ड बनाएँ" },
  verify: { subject: "ईमेल की पुष्टि करें", intro: "अपने ईमेल की पुष्टि के लिए यह लिंक खोलें। लिंक 24 घंटे तक मान्य है।", action: "ईमेल की पुष्टि करें" },
  payment: { subject: (receipt) => `भुगतान मिल गया, ${receipt}`, intro: "धन्यवाद, हमें आपका भुगतान मिल गया है।", receipt: "रसीद संख्या", page: "पेज", total: "कुल", live: "आपका पेज प्रकाशित हो गया है और साझा करने के लिए तैयार है:", draft: "आपका पेज अभी प्रकाशित नहीं हुआ है। इसे पूरा करें, फिर डैशबोर्ड से प्रकाशित करें।", action: "रसीद देखें" },
  published: { subject: (title) => `${title} प्रकाशित हो गया`, intro: (title) => `पेज "${title}" प्रकाशित हो गया है। यह पता अपने मेहमानों या प्राप्तकर्ताओं के साथ साझा करें:`, action: "पेज खोलें" },
  password: { subject: "आपका पासवर्ड बदल दिया गया", intro: "आपके खाते का पासवर्ड अभी-अभी बदला गया है।", warning: "अगर यह आपने नहीं किया, तो तुरंत नया पासवर्ड बनाएँ।", action: "नया पासवर्ड बनाएँ" },
  guestData: { subject: (title) => `${title} का मेहमान डेटा हटाया जाएगा`, intro: (title, date) => `पेज "${title}" संग्रहित है। इसकी मेहमान सूची, RSVP और शुभकामनाएँ ${date} को अपने आप हटा दी जाएँगी।`, keep: "जो जानकारी अब भी चाहिए, उसे पहले सहेज लें। हटाया गया डेटा वापस नहीं लाया जा सकता।", action: "मेहमान डेटा देखें" },
};

const zh: EmailMessages = {
  hello: (name) => `${name}，您好：`,
  ignore: "如果这不是您本人的操作，请忽略此邮件。",
  reset: { subject: "重置密码", intro: "打开此链接设置新密码，链接 1 小时内有效。", action: "设置新密码" },
  verify: { subject: "确认邮箱", intro: "打开此链接确认您的邮箱，链接 24 小时内有效。", action: "确认邮箱" },
  payment: { subject: (receipt) => `已收到付款，${receipt}`, intro: "谢谢，我们已收到您的付款。", receipt: "收据编号", page: "页面", total: "合计", live: "您的页面已发布，可以分享了：", draft: "您的页面尚未发布。请补充内容，然后在控制台发布。", action: "查看收据" },
  published: { subject: (title) => `${title} 已发布`, intro: (title) => `页面“${title}”已发布。将此网址分享给宾客或收件人：`, action: "打开页面" },
  password: { subject: "您的密码已更改", intro: "您的账户密码刚刚已更改。", warning: "如果不是您本人操作，请立即设置新密码。", action: "设置新密码" },
  guestData: { subject: (title) => `${title} 的宾客数据即将删除`, intro: (title, date) => `页面“${title}”已归档。其宾客名单、出席回复和祝福将于${date}自动删除。`, keep: "请提前保存仍需要的内容。数据删除后无法恢复。", action: "查看宾客数据" },
};

const ja: EmailMessages = {
  hello: (name) => `${name} 様`,
  ignore: "お心当たりがない場合は、このメールを無視してください。",
  reset: { subject: "パスワードの再設定", intro: "このリンクを開いて新しいパスワードを設定してください。リンクの有効期限は1時間です。", action: "新しいパスワードを設定" },
  verify: { subject: "メールアドレスの確認", intro: "このリンクを開いてメールアドレスを確認してください。リンクの有効期限は24時間です。", action: "メールアドレスを確認" },
  payment: { subject: (receipt) => `お支払いを受け付けました（${receipt}）`, intro: "ありがとうございます。お支払いを確認しました。", receipt: "領収書番号", page: "ページ", total: "合計", live: "ページが公開され、共有できるようになりました：", draft: "ページはまだ公開されていません。内容を入力し、ダッシュボードから公開してください。", action: "領収書を見る" },
  published: { subject: (title) => `「${title}」を公開しました`, intro: (title) => `ページ「${title}」を公開しました。このアドレスをゲストや受取人に共有してください：`, action: "ページを開く" },
  password: { subject: "パスワードが変更されました", intro: "アカウントのパスワードが変更されました。", warning: "ご自身による変更でない場合は、すぐに新しいパスワードを設定してください。", action: "新しいパスワードを設定" },
  guestData: { subject: (title) => `「${title}」のゲスト情報が削除されます`, intro: (title, date) => `ページ「${title}」はアーカイブされています。ゲストリスト、出欠の返信、お祝いメッセージは${date}に自動的に削除されます。`, keep: "必要な情報はそれまでに保存してください。削除後は復元できません。", action: "ゲスト情報を見る" },
};

const ko: EmailMessages = {
  hello: (name) => `${name}님, 안녕하세요.`,
  ignore: "본인이 요청하지 않았다면 이 이메일을 무시하세요.",
  reset: { subject: "비밀번호 재설정", intro: "이 링크를 열어 새 비밀번호를 만드세요. 링크는 1시간 동안 유효합니다.", action: "새 비밀번호 만들기" },
  verify: { subject: "이메일 확인", intro: "이 링크를 열어 이메일을 확인하세요. 링크는 24시간 동안 유효합니다.", action: "이메일 확인" },
  payment: { subject: (receipt) => `결제가 완료되었습니다, ${receipt}`, intro: "감사합니다. 결제가 확인되었습니다.", receipt: "영수증 번호", page: "페이지", total: "합계", live: "페이지가 게시되어 공유할 수 있습니다:", draft: "페이지가 아직 게시되지 않았습니다. 내용을 완성한 뒤 대시보드에서 게시하세요.", action: "영수증 보기" },
  published: { subject: (title) => `${title} 페이지가 게시되었습니다`, intro: (title) => `"${title}" 페이지가 게시되었습니다. 이 주소를 하객이나 받는 분에게 공유하세요:`, action: "페이지 열기" },
  password: { subject: "비밀번호가 변경되었습니다", intro: "계정의 비밀번호가 방금 변경되었습니다.", warning: "본인이 변경하지 않았다면 즉시 새 비밀번호를 만드세요.", action: "새 비밀번호 만들기" },
  guestData: { subject: (title) => `${title}의 하객 정보가 삭제될 예정입니다`, intro: (title, date) => `"${title}" 페이지가 보관되었습니다. 하객 명단, 참석 회신, 축하 메시지는 ${date}에 자동으로 삭제됩니다.`, keep: "필요한 내용은 그 전에 저장하세요. 삭제된 정보는 복구할 수 없습니다.", action: "하객 정보 보기" },
};

const CATALOGS: Record<Locale, EmailMessages> = { id, en, ms, es, pt, fr, de, ar, hi, zh, ja, ko };

export const emailMessages = (locale: Locale): EmailMessages => CATALOGS[locale];
