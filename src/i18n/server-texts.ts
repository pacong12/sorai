import type { Locale } from "./locales";

/** Texts of the pages the server draws outside the site and the dashboard: password help, "not found" and the reception desk. */
export type ServerTexts = {
  notFound: { title: string; intro: string; home: string };
  forgot: { title: string; intro: string; email: string; send: string; back: string };
  reset: { title: string; intro: string; password: string; save: string; again: string };
  desk: {
    title: string; signIn: string; signOut: string; back: string; guests: string; people: string; recipients: string; search: string; searchLabel: string; noMatch: string;
    arrived: (people: number) => string; notArrived: string; rsvp: (people: number) => string; count: string; markArrived: string; update: string; undo: string;
  };
  codes: Record<ServerCode, string>;
};
type ServerCode = "invalid_input" | "reset_locked" | "token_invalid" | "ok_reset_sent" | "ok_checked_in" | "ok_checkin_undone" | "checkin_pin_wrong" | "checkin_locked" | "checkin_guest_unknown";

const TEXTS: Record<Locale, ServerTexts> = {
  en: {
    notFound: { title: "Page not found", intro: "Check the link you opened.", home: "Go to the home page" },
    forgot: { title: "Forgot your password?", intro: "We will email you a link to choose a new one.", email: "Email", send: "Send link", back: "Back to sign in" },
    reset: { title: "New password", intro: "Once saved, all your other devices are signed out.", password: "New password", save: "Save", again: "Request a new link" },
    desk: {
      title: "Reception desk", signIn: "Sign in", signOut: "Leave the desk", back: "Back to the desk", guests: "Guests arrived", people: "People arrived", recipients: "Recipients", search: "Search", searchLabel: "Search name or code", noMatch: "No guests match.",
      arrived: (people) => `Arrived · ${people} ${people === 1 ? "person" : "people"}`, notArrived: "Not here yet", rsvp: (people) => `RSVP: ${people} ${people === 1 ? "person" : "people"}`, count: "Number of people", markArrived: "Mark as arrived", update: "Update", undo: "Undo check-in",
    },
    codes: {
      invalid_input: "Please check what you entered.", reset_locked: "Too many reset requests. Try again in 1 hour.", token_invalid: "This link is invalid or has expired. Request a new one.", ok_reset_sent: "If that email is registered, a reset link is on its way. Check your inbox and spam folder.",
      ok_checked_in: "Guest marked as arrived.", ok_checkin_undone: "Check-in undone.", checkin_pin_wrong: "Wrong PIN.", checkin_locked: "Too many PIN attempts. Try again in 15 minutes.", checkin_guest_unknown: "Guest not found.",
    },
  },
  id: {
    notFound: { title: "Halaman tidak ditemukan", intro: "Periksa kembali link yang Anda buka.", home: "Ke beranda" },
    forgot: { title: "Lupa kata sandi", intro: "Kami kirim link untuk membuat kata sandi baru ke email Anda.", email: "Email", send: "Kirim link", back: "Kembali ke halaman masuk" },
    reset: { title: "Kata sandi baru", intro: "Setelah disimpan, semua sesi lama akan keluar.", password: "Kata sandi baru", save: "Simpan", again: "Minta link baru" },
    desk: {
      title: "Meja penerima tamu", signIn: "Masuk", signOut: "Keluar dari meja", back: "Kembali ke meja", guests: "Tamu hadir", people: "Orang hadir", recipients: "Penerima", search: "Cari", searchLabel: "Cari nama atau kode", noMatch: "Tidak ada tamu yang cocok.",
      arrived: (people) => `Hadir · ${people} orang`, notArrived: "Belum datang", rsvp: (people) => `Konfirmasi RSVP: ${people} orang`, count: "Jumlah orang", markArrived: "Tandai hadir", update: "Perbarui", undo: "Batalkan check-in",
    },
    codes: {
      invalid_input: "Periksa kembali isian Anda.", reset_locked: "Terlalu banyak permintaan atur ulang. Coba lagi dalam 1 jam.", token_invalid: "Link tidak valid atau sudah kedaluwarsa. Minta link baru.", ok_reset_sent: "Kalau email itu terdaftar, link atur ulang sudah dikirim. Periksa kotak masuk dan folder spam.",
      ok_checked_in: "Tamu ditandai hadir.", ok_checkin_undone: "Check-in dibatalkan.", checkin_pin_wrong: "PIN salah.", checkin_locked: "Terlalu banyak percobaan PIN. Coba lagi 15 menit lagi.", checkin_guest_unknown: "Tamu tidak ditemukan.",
    },
  },
  ms: {
    notFound: { title: "Halaman tidak dijumpai", intro: "Semak semula pautan yang anda buka.", home: "Ke laman utama" },
    forgot: { title: "Lupa kata laluan?", intro: "Kami akan menghantar pautan untuk membuat kata laluan baharu ke e-mel anda.", email: "E-mel", send: "Hantar pautan", back: "Kembali ke log masuk" },
    reset: { title: "Kata laluan baharu", intro: "Selepas disimpan, semua peranti lain akan dilog keluar.", password: "Kata laluan baharu", save: "Simpan", again: "Minta pautan baharu" },
    desk: {
      title: "Meja penyambut tetamu", signIn: "Masuk", signOut: "Keluar dari meja", back: "Kembali ke meja", guests: "Tetamu hadir", people: "Orang hadir", recipients: "Penerima", search: "Cari", searchLabel: "Cari nama atau kod", noMatch: "Tiada tetamu yang sepadan.",
      arrived: (people) => `Hadir · ${people} orang`, notArrived: "Belum tiba", rsvp: (people) => `RSVP: ${people} orang`, count: "Bilangan orang", markArrived: "Tandakan hadir", update: "Kemas kini", undo: "Batalkan daftar masuk",
    },
    codes: {
      invalid_input: "Sila semak semula maklumat anda.", reset_locked: "Terlalu banyak permintaan. Cuba lagi dalam 1 jam.", token_invalid: "Pautan tidak sah atau sudah tamat tempoh. Minta pautan baharu.", ok_reset_sent: "Jika e-mel itu berdaftar, pautan telah dihantar. Semak peti masuk dan folder spam.",
      ok_checked_in: "Tetamu ditandakan hadir.", ok_checkin_undone: "Daftar masuk dibatalkan.", checkin_pin_wrong: "PIN salah.", checkin_locked: "Terlalu banyak percubaan PIN. Cuba lagi dalam 15 minit.", checkin_guest_unknown: "Tetamu tidak dijumpai.",
    },
  },
  es: {
    notFound: { title: "Página no encontrada", intro: "Revisa el enlace que has abierto.", home: "Ir al inicio" },
    forgot: { title: "¿Olvidaste tu contraseña?", intro: "Te enviaremos por correo un enlace para crear una nueva.", email: "Correo electrónico", send: "Enviar enlace", back: "Volver a iniciar sesión" },
    reset: { title: "Contraseña nueva", intro: "Al guardarla, se cerrará la sesión en tus otros dispositivos.", password: "Contraseña nueva", save: "Guardar", again: "Pedir otro enlace" },
    desk: {
      title: "Recepción de invitados", signIn: "Entrar", signOut: "Salir de la recepción", back: "Volver a la recepción", guests: "Invitados presentes", people: "Personas presentes", recipients: "Destinatarios", search: "Buscar", searchLabel: "Buscar nombre o código", noMatch: "Ningún invitado coincide.",
      arrived: (people) => `Presente · ${people} ${people === 1 ? "persona" : "personas"}`, notArrived: "Aún no ha llegado", rsvp: (people) => `Confirmó: ${people} ${people === 1 ? "persona" : "personas"}`, count: "Número de personas", markArrived: "Marcar llegada", update: "Actualizar", undo: "Anular llegada",
    },
    codes: {
      invalid_input: "Revisa los datos introducidos.", reset_locked: "Demasiadas solicitudes. Inténtalo de nuevo en 1 hora.", token_invalid: "El enlace no es válido o ha caducado. Pide uno nuevo.", ok_reset_sent: "Si ese correo está registrado, te hemos enviado un enlace. Revisa la bandeja de entrada y el correo no deseado.",
      ok_checked_in: "Llegada registrada.", ok_checkin_undone: "Llegada anulada.", checkin_pin_wrong: "PIN incorrecto.", checkin_locked: "Demasiados intentos con el PIN. Inténtalo de nuevo en 15 minutos.", checkin_guest_unknown: "Invitado no encontrado.",
    },
  },
  pt: {
    notFound: { title: "Página não encontrada", intro: "Confira o link que você abriu.", home: "Ir para o início" },
    forgot: { title: "Esqueceu a senha?", intro: "Enviaremos por e-mail um link para criar uma nova.", email: "E-mail", send: "Enviar link", back: "Voltar para o login" },
    reset: { title: "Nova senha", intro: "Ao salvar, seus outros dispositivos serão desconectados.", password: "Nova senha", save: "Salvar", again: "Pedir outro link" },
    desk: {
      title: "Recepção de convidados", signIn: "Entrar", signOut: "Sair da recepção", back: "Voltar à recepção", guests: "Convidados presentes", people: "Pessoas presentes", recipients: "Destinatários", search: "Buscar", searchLabel: "Buscar nome ou código", noMatch: "Nenhum convidado encontrado.",
      arrived: (people) => `Presente · ${people} ${people === 1 ? "pessoa" : "pessoas"}`, notArrived: "Ainda não chegou", rsvp: (people) => `Confirmou: ${people} ${people === 1 ? "pessoa" : "pessoas"}`, count: "Número de pessoas", markArrived: "Marcar chegada", update: "Atualizar", undo: "Desfazer chegada",
    },
    codes: {
      invalid_input: "Confira os dados informados.", reset_locked: "Muitas solicitações. Tente novamente em 1 hora.", token_invalid: "O link é inválido ou expirou. Peça um novo.", ok_reset_sent: "Se esse e-mail estiver cadastrado, enviamos um link. Confira a caixa de entrada e o spam.",
      ok_checked_in: "Chegada registrada.", ok_checkin_undone: "Chegada desfeita.", checkin_pin_wrong: "PIN incorreto.", checkin_locked: "Muitas tentativas de PIN. Tente novamente em 15 minutos.", checkin_guest_unknown: "Convidado não encontrado.",
    },
  },
  fr: {
    notFound: { title: "Page introuvable", intro: "Vérifiez le lien que vous avez ouvert.", home: "Aller à l’accueil" },
    forgot: { title: "Mot de passe oublié ?", intro: "Nous vous enverrons par e-mail un lien pour en créer un nouveau.", email: "E-mail", send: "Envoyer le lien", back: "Retour à la connexion" },
    reset: { title: "Nouveau mot de passe", intro: "Une fois enregistré, vos autres appareils seront déconnectés.", password: "Nouveau mot de passe", save: "Enregistrer", again: "Demander un autre lien" },
    desk: {
      title: "Accueil des invités", signIn: "Entrer", signOut: "Quitter l’accueil", back: "Retour à l’accueil des invités", guests: "Invités arrivés", people: "Personnes présentes", recipients: "Destinataires", search: "Rechercher", searchLabel: "Rechercher un nom ou un code", noMatch: "Aucun invité trouvé.",
      arrived: (people) => `Arrivé · ${people} ${people === 1 ? "personne" : "personnes"}`, notArrived: "Pas encore arrivé", rsvp: (people) => `Réponse : ${people} ${people === 1 ? "personne" : "personnes"}`, count: "Nombre de personnes", markArrived: "Marquer comme arrivé", update: "Mettre à jour", undo: "Annuler l’arrivée",
    },
    codes: {
      invalid_input: "Vérifiez les informations saisies.", reset_locked: "Trop de demandes. Réessayez dans 1 heure.", token_invalid: "Ce lien n’est pas valide ou a expiré. Demandez-en un nouveau.", ok_reset_sent: "Si cette adresse est enregistrée, un lien vient d’être envoyé. Vérifiez votre boîte de réception et vos indésirables.",
      ok_checked_in: "Arrivée enregistrée.", ok_checkin_undone: "Arrivée annulée.", checkin_pin_wrong: "Code PIN incorrect.", checkin_locked: "Trop d’essais. Réessayez dans 15 minutes.", checkin_guest_unknown: "Invité introuvable.",
    },
  },
  de: {
    notFound: { title: "Seite nicht gefunden", intro: "Bitte prüfen Sie den geöffneten Link.", home: "Zur Startseite" },
    forgot: { title: "Passwort vergessen?", intro: "Wir senden Ihnen per E-Mail einen Link für ein neues Passwort.", email: "E-Mail", send: "Link senden", back: "Zurück zur Anmeldung" },
    reset: { title: "Neues Passwort", intro: "Nach dem Speichern werden Ihre anderen Geräte abgemeldet.", password: "Neues Passwort", save: "Speichern", again: "Neuen Link anfordern" },
    desk: {
      title: "Gästeempfang", signIn: "Anmelden", signOut: "Empfang verlassen", back: "Zurück zum Empfang", guests: "Gäste da", people: "Personen da", recipients: "Empfänger", search: "Suchen", searchLabel: "Name oder Code suchen", noMatch: "Kein passender Gast gefunden.",
      arrived: (people) => `Da · ${people} ${people === 1 ? "Person" : "Personen"}`, notArrived: "Noch nicht da", rsvp: (people) => `Zugesagt: ${people} ${people === 1 ? "Person" : "Personen"}`, count: "Anzahl der Personen", markArrived: "Als angekommen markieren", update: "Aktualisieren", undo: "Check-in rückgängig machen",
    },
    codes: {
      invalid_input: "Bitte prüfen Sie Ihre Eingaben.", reset_locked: "Zu viele Anfragen. Versuchen Sie es in 1 Stunde erneut.", token_invalid: "Der Link ist ungültig oder abgelaufen. Fordern Sie einen neuen an.", ok_reset_sent: "Falls diese E-Mail registriert ist, wurde ein Link gesendet. Prüfen Sie Posteingang und Spam-Ordner.",
      ok_checked_in: "Gast als angekommen markiert.", ok_checkin_undone: "Check-in rückgängig gemacht.", checkin_pin_wrong: "Falsche PIN.", checkin_locked: "Zu viele PIN-Versuche. Versuchen Sie es in 15 Minuten erneut.", checkin_guest_unknown: "Gast nicht gefunden.",
    },
  },
  ar: {
    notFound: { title: "الصفحة غير موجودة", intro: "تحقق من الرابط الذي فتحته.", home: "الذهاب إلى الصفحة الرئيسية" },
    forgot: { title: "هل نسيت كلمة المرور؟", intro: "سنرسل إلى بريدك رابطًا لإنشاء كلمة مرور جديدة.", email: "البريد الإلكتروني", send: "إرسال الرابط", back: "العودة إلى تسجيل الدخول" },
    reset: { title: "كلمة مرور جديدة", intro: "بعد الحفظ، سيتم تسجيل الخروج من أجهزتك الأخرى.", password: "كلمة المرور الجديدة", save: "حفظ", again: "طلب رابط جديد" },
    desk: {
      title: "مكتب الاستقبال", signIn: "دخول", signOut: "مغادرة المكتب", back: "العودة إلى المكتب", guests: "الضيوف الحاضرون", people: "الأشخاص الحاضرون", recipients: "المدعوون", search: "بحث", searchLabel: "ابحث بالاسم أو الرمز", noMatch: "لا يوجد ضيف مطابق.",
      arrived: (people) => `حضر · عدد الأشخاص: ${people}`, notArrived: "لم يصل بعد", rsvp: (people) => `تأكيد الحضور: ${people}`, count: "عدد الأشخاص", markArrived: "تسجيل الحضور", update: "تحديث", undo: "إلغاء تسجيل الحضور",
    },
    codes: {
      invalid_input: "يرجى مراجعة البيانات المدخلة.", reset_locked: "طلبات كثيرة جدًا. حاول مجددًا بعد ساعة.", token_invalid: "الرابط غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا.", ok_reset_sent: "إذا كان هذا البريد مسجلاً فقد أرسلنا رابطًا إليه. تحقق من صندوق الوارد والرسائل غير المرغوب فيها.",
      ok_checked_in: "تم تسجيل حضور الضيف.", ok_checkin_undone: "تم إلغاء تسجيل الحضور.", checkin_pin_wrong: "رمز PIN غير صحيح.", checkin_locked: "محاولات كثيرة جدًا. حاول مجددًا بعد 15 دقيقة.", checkin_guest_unknown: "الضيف غير موجود.",
    },
  },
  hi: {
    notFound: { title: "पेज नहीं मिला", intro: "खोले गए लिंक को जाँचें।", home: "होम पेज पर जाएँ" },
    forgot: { title: "पासवर्ड भूल गए?", intro: "हम नया पासवर्ड बनाने का लिंक आपके ईमेल पर भेजेंगे।", email: "ईमेल", send: "लिंक भेजें", back: "साइन इन पर वापस जाएँ" },
    reset: { title: "नया पासवर्ड", intro: "सेव करने के बाद आपके बाकी डिवाइस साइन आउट हो जाएँगे।", password: "नया पासवर्ड", save: "सेव करें", again: "नया लिंक माँगें" },
    desk: {
      title: "स्वागत डेस्क", signIn: "प्रवेश करें", signOut: "डेस्क छोड़ें", back: "डेस्क पर वापस जाएँ", guests: "आए हुए मेहमान", people: "आए हुए लोग", recipients: "प्राप्तकर्ता", search: "खोजें", searchLabel: "नाम या कोड खोजें", noMatch: "कोई मेल खाता मेहमान नहीं मिला।",
      arrived: (people) => `आ गए · ${people} लोग`, notArrived: "अभी नहीं आए", rsvp: (people) => `RSVP: ${people} लोग`, count: "लोगों की संख्या", markArrived: "आगमन दर्ज करें", update: "अपडेट करें", undo: "चेक-इन रद्द करें",
    },
    codes: {
      invalid_input: "कृपया भरी गई जानकारी जाँचें।", reset_locked: "बहुत अधिक अनुरोध। 1 घंटे बाद फिर कोशिश करें।", token_invalid: "लिंक अमान्य है या उसकी समय-सीमा समाप्त हो गई है। नया लिंक माँगें।", ok_reset_sent: "अगर यह ईमेल पंजीकृत है, तो लिंक भेज दिया गया है। इनबॉक्स और स्पैम फ़ोल्डर देखें।",
      ok_checked_in: "मेहमान का आगमन दर्ज हो गया।", ok_checkin_undone: "चेक-इन रद्द हो गया।", checkin_pin_wrong: "गलत PIN।", checkin_locked: "PIN की बहुत अधिक कोशिशें। 15 मिनट बाद फिर कोशिश करें।", checkin_guest_unknown: "मेहमान नहीं मिला।",
    },
  },
  zh: {
    notFound: { title: "找不到页面", intro: "请检查您打开的链接。", home: "返回首页" },
    forgot: { title: "忘记密码？", intro: "我们会向您的邮箱发送设置新密码的链接。", email: "邮箱", send: "发送链接", back: "返回登录" },
    reset: { title: "新密码", intro: "保存后，您的其他设备将退出登录。", password: "新密码", save: "保存", again: "重新获取链接" },
    desk: {
      title: "签到台", signIn: "进入", signOut: "离开签到台", back: "返回签到台", guests: "已到宾客", people: "已到人数", recipients: "收件人", search: "搜索", searchLabel: "搜索姓名或代码", noMatch: "没有匹配的宾客。",
      arrived: (people) => `已到 · ${people} 人`, notArrived: "尚未到达", rsvp: (people) => `回复出席：${people} 人`, count: "人数", markArrived: "标记为已到", update: "更新", undo: "撤销签到",
    },
    codes: {
      invalid_input: "请检查您填写的内容。", reset_locked: "请求次数过多，请 1 小时后再试。", token_invalid: "链接无效或已过期，请重新获取。", ok_reset_sent: "如果该邮箱已注册，链接已发送。请查看收件箱和垃圾邮件。",
      ok_checked_in: "已标记宾客到达。", ok_checkin_undone: "已撤销签到。", checkin_pin_wrong: "PIN 码错误。", checkin_locked: "PIN 码尝试次数过多，请 15 分钟后再试。", checkin_guest_unknown: "找不到该宾客。",
    },
  },
  ja: {
    notFound: { title: "ページが見つかりません", intro: "開いたリンクをご確認ください。", home: "ホームへ" },
    forgot: { title: "パスワードをお忘れですか？", intro: "新しいパスワードを設定するリンクをメールでお送りします。", email: "メールアドレス", send: "リンクを送信", back: "ログインに戻る" },
    reset: { title: "新しいパスワード", intro: "保存すると、他の端末からはログアウトされます。", password: "新しいパスワード", save: "保存", again: "リンクを再発行" },
    desk: {
      title: "受付", signIn: "入る", signOut: "受付を終了", back: "受付に戻る", guests: "到着したゲスト", people: "到着人数", recipients: "招待者", search: "検索", searchLabel: "名前またはコードで検索", noMatch: "該当するゲストはいません。",
      arrived: (people) => `到着済み · ${people}名`, notArrived: "未到着", rsvp: (people) => `出席の返信：${people}名`, count: "人数", markArrived: "到着を記録", update: "更新", undo: "受付を取り消す",
    },
    codes: {
      invalid_input: "入力内容をご確認ください。", reset_locked: "リクエストが多すぎます。1時間後にもう一度お試しください。", token_invalid: "リンクが無効か、有効期限が切れています。再発行してください。", ok_reset_sent: "登録済みのメールアドレスであれば、リンクをお送りしました。受信トレイと迷惑メールをご確認ください。",
      ok_checked_in: "到着を記録しました。", ok_checkin_undone: "受付を取り消しました。", checkin_pin_wrong: "PINが違います。", checkin_locked: "PINの試行回数が多すぎます。15分後にもう一度お試しください。", checkin_guest_unknown: "ゲストが見つかりません。",
    },
  },
  ko: {
    notFound: { title: "페이지를 찾을 수 없습니다", intro: "열었던 링크를 확인해 주세요.", home: "홈으로 가기" },
    forgot: { title: "비밀번호를 잊으셨나요?", intro: "새 비밀번호를 만들 수 있는 링크를 이메일로 보내 드립니다.", email: "이메일", send: "링크 보내기", back: "로그인으로 돌아가기" },
    reset: { title: "새 비밀번호", intro: "저장하면 다른 기기에서 로그아웃됩니다.", password: "새 비밀번호", save: "저장", again: "새 링크 요청" },
    desk: {
      title: "접수대", signIn: "들어가기", signOut: "접수대 나가기", back: "접수대로 돌아가기", guests: "도착한 손님", people: "도착한 인원", recipients: "초대 대상", search: "검색", searchLabel: "이름 또는 코드 검색", noMatch: "일치하는 손님이 없습니다.",
      arrived: (people) => `도착 · ${people}명`, notArrived: "아직 도착하지 않음", rsvp: (people) => `참석 회신: ${people}명`, count: "인원수", markArrived: "도착 표시", update: "수정", undo: "체크인 취소",
    },
    codes: {
      invalid_input: "입력한 내용을 확인해 주세요.", reset_locked: "요청이 너무 많습니다. 1시간 후에 다시 시도해 주세요.", token_invalid: "링크가 잘못되었거나 만료되었습니다. 새 링크를 요청해 주세요.", ok_reset_sent: "등록된 이메일이라면 링크를 보냈습니다. 받은편지함과 스팸함을 확인해 주세요.",
      ok_checked_in: "도착으로 표시했습니다.", ok_checkin_undone: "체크인을 취소했습니다.", checkin_pin_wrong: "PIN이 틀렸습니다.", checkin_locked: "PIN 시도가 너무 많습니다. 15분 후에 다시 시도해 주세요.", checkin_guest_unknown: "손님을 찾을 수 없습니다.",
    },
  },
};

export const serverTexts = (locale: Locale): ServerTexts => TEXTS[locale];

/** The text of a `?msg=` code; anything else shows nothing. */
export const serverMessage = (texts: ServerTexts, code: string | undefined): string | undefined => (code !== undefined && Object.hasOwn(texts.codes, code) ? texts.codes[code as ServerCode] : undefined);
