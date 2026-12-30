import { COMMON_TASKS, CUSTOM_TASKS, type PlanCustom, type PlanTaskKey, PLAN_CUSTOMS } from "../domain/planner";
import type { Locale } from "./locales";

/** T-122: the tasks of the wedding planner, one per line in the order of COMMON_TASKS and then of the first four customs in CUSTOM_TASKS. They are copied into a plan, where couples change them as they like. */
const COMMON: Record<Locale, string> = {
  en: `Talk about the wedding you both want
Agree on a budget and who pays for what
Write a first guest list
Visit venues and book one
Fix the date with both families
Choose the caterer and taste the menu
Book a photographer and videographer
Look for the dress and the suit
Book the music or the host
Choose the style, flowers and decorations
Send a save the date
Choose the rings
Book make-up and hair, and plan a trial
Plan and book the honeymoon
Collect the papers for the marriage registration
Settle the menu and the drinks
Send the invitations
Arrange transport and places to stay
Final fitting of the outfits
Ask guests who have not answered yet
Make the seating plan
Write the schedule of the day and share it with everyone who helps
Pay what is still open and confirm every vendor
Pack an emergency kit
Rest, and hand your phone to someone you trust
Thank your guests and vendors
Ask when the officiant or imam is free and book the ceremony
Agree on the mahr
Confirm the guardian and the witnesses
Check the prayer times against the schedule
Book the church and speak to the minister
Follow the marriage preparation course
Choose the readings and hymns
Rehearse the ceremony
Ask for an auspicious date and time
Book the priest and talk through the rites
Plan the mehndi and sangeet
Order the mandap and the garlands
Choose an auspicious date
Prepare the betrothal gifts
Plan the tea ceremony with both families
Prepare the red envelopes`,
  id: `Bicarakan pernikahan yang Anda berdua inginkan
Sepakati anggaran dan siapa membayar apa
Tulis daftar tamu pertama
Kunjungi gedung atau tempat, lalu pesan satu
Tetapkan tanggal bersama kedua keluarga
Pilih katering dan cicipi menunya
Pesan fotografer dan videografer
Cari gaun dan setelan
Pesan musik atau pembawa acara
Pilih gaya, bunga, dan dekorasi
Kirim kabar tanggal pernikahan
Pilih cincin
Pesan rias pengantin dan jadwalkan tes rias
Rencanakan dan pesan bulan madu
Lengkapi berkas untuk pencatatan nikah
Pastikan menu dan minuman
Kirim undangan
Atur kendaraan dan penginapan
Coba busana untuk terakhir kali
Tanyakan tamu yang belum menjawab
Susun tempat duduk
Tulis rundown dan bagikan ke semua yang membantu
Lunasi yang belum dibayar dan konfirmasi semua vendor
Siapkan kotak darurat
Istirahat, dan titipkan HP ke orang yang dipercaya
Ucapkan terima kasih kepada tamu dan vendor
Tanyakan jadwal penghulu dan pesan waktu akad
Sepakati mahar
Pastikan wali dan saksi
Cocokkan jadwal acara dengan waktu salat
Pesan gereja dan temui pendeta atau pastor
Ikuti bimbingan pranikah
Pilih bacaan dan lagu pujian
Gladi bersih pemberkatan
Minta hari dan jam baik
Pesan pendeta Hindu dan bahas urutan upacara
Rencanakan mehndi dan sangeet
Pesan mandap dan kalung bunga
Pilih tanggal baik
Siapkan seserahan sangjit
Rencanakan tea pai dengan kedua keluarga
Siapkan angpau`,
  ms: `Bincangkan majlis yang anda berdua mahukan
Tetapkan bajet dan siapa membayar apa
Tulis senarai tetamu pertama
Lawat dewan atau tempat dan tempah satu
Tetapkan tarikh bersama kedua-dua keluarga
Pilih katering dan rasa menunya
Tempah jurugambar dan juruvideo
Cari baju pengantin
Tempah muzik atau pengacara
Pilih gaya, bunga dan hiasan
Hantar makluman tarikh
Pilih cincin
Tempah solekan dan jadualkan sesi cubaan
Rancang dan tempah bulan madu
Lengkapkan dokumen pendaftaran nikah
Muktamadkan menu dan minuman
Hantar jemputan
Atur pengangkutan dan penginapan
Cuba pakaian buat kali terakhir
Tanya tetamu yang belum menjawab
Susun tempat duduk
Tulis atur cara dan kongsi dengan semua yang membantu
Jelaskan baki bayaran dan sahkan semua vendor
Sediakan kit kecemasan
Berehat, dan serahkan telefon kepada orang yang dipercayai
Ucapkan terima kasih kepada tetamu dan vendor
Tanya jadual jurunikah dan tempah waktu akad
Tetapkan mas kahwin
Sahkan wali dan saksi
Padankan atur cara dengan waktu solat
Tempah gereja dan jumpa paderi
Hadiri kursus persediaan perkahwinan
Pilih bacaan dan lagu pujian
Raptai upacara
Minta hari dan waktu yang baik
Tempah sami dan bincang urutan upacara
Rancang mehndi dan sangeet
Tempah mandap dan kalungan bunga
Pilih tarikh yang baik
Sediakan hantaran pertunangan
Rancang upacara minum teh dengan kedua-dua keluarga
Sediakan angpau`,
  es: `Hablar de la boda que quieren los dos
Acordar el presupuesto y quién paga qué
Escribir una primera lista de invitados
Visitar lugares y reservar uno
Fijar la fecha con las dos familias
Elegir el catering y probar el menú
Reservar fotógrafo y vídeo
Buscar el vestido y el traje
Reservar la música o al presentador
Elegir el estilo, las flores y la decoración
Avisar de la fecha
Elegir los anillos
Reservar maquillaje y peinado, con una prueba
Planear y reservar la luna de miel
Reunir los papeles para el registro
Cerrar el menú y las bebidas
Enviar las invitaciones
Organizar el transporte y el alojamiento
Última prueba de la ropa
Preguntar a quien no ha respondido
Hacer el plano de mesas
Escribir el horario del día y compartirlo con quienes ayudan
Pagar lo pendiente y confirmar a cada proveedor
Preparar un kit de emergencia
Descansar y dejar el teléfono a alguien de confianza
Dar las gracias a invitados y proveedores
Preguntar cuándo puede el imán y reservar la ceremonia
Acordar el mahr
Confirmar al tutor y a los testigos
Comprobar las horas de oración en el horario
Reservar la iglesia y hablar con el sacerdote
Hacer el curso prematrimonial
Elegir las lecturas y los cantos
Ensayar la ceremonia
Pedir una fecha y una hora propicias
Reservar al sacerdote y repasar los ritos
Planear el mehndi y el sangeet
Encargar el mandap y las guirnaldas
Elegir una fecha propicia
Preparar los regalos de compromiso
Planear la ceremonia del té con las dos familias
Preparar los sobres rojos`,
  pt: `Conversem sobre o casamento que vocês dois querem
Combinem o orçamento e quem paga o quê
Escrevam a primeira lista de convidados
Visitem espaços e reservem um
Definam a data com as duas famílias
Escolham o buffet e provem o cardápio
Contratem fotógrafo e filmagem
Procurem o vestido e o traje
Contratem a música ou o mestre de cerimônias
Escolham o estilo, as flores e a decoração
Avisem a data
Escolham as alianças
Contratem maquiagem e cabelo, com um teste
Planejem e reservem a lua de mel
Reúnam os documentos para o cartório
Fechem o cardápio e as bebidas
Enviem os convites
Organizem transporte e hospedagem
Última prova das roupas
Perguntem a quem ainda não respondeu
Montem o mapa de mesas
Escrevam o roteiro do dia e compartilhem com quem ajuda
Paguem o que falta e confirmem cada fornecedor
Preparem um kit de emergência
Descansem e deixem o celular com alguém de confiança
Agradeçam aos convidados e fornecedores
Vejam a agenda do imã e reservem a cerimônia
Combinem o mahr
Confirmem o tutor e as testemunhas
Confiram os horários de oração no roteiro
Reservem a igreja e falem com o celebrante
Façam o curso de noivos
Escolham as leituras e os cantos
Ensaiem a cerimônia
Peçam uma data e hora auspiciosas
Reservem o sacerdote e revejam os ritos
Planejem o mehndi e o sangeet
Encomendem o mandap e as guirlandas
Escolham uma data auspiciosa
Preparem os presentes de noivado
Planejem a cerimônia do chá com as duas famílias
Preparem os envelopes vermelhos`,
  fr: `Parlez du mariage que vous voulez tous les deux
Fixez le budget et qui paie quoi
Écrivez une première liste d’invités
Visitez des lieux et réservez-en un
Arrêtez la date avec les deux familles
Choisissez le traiteur et goûtez le menu
Réservez photographe et vidéaste
Cherchez la robe et le costume
Réservez la musique ou l’animateur
Choisissez le style, les fleurs et la décoration
Annoncez la date
Choisissez les alliances
Réservez maquillage et coiffure, avec un essai
Préparez et réservez le voyage de noces
Réunissez les papiers pour la mairie
Arrêtez le menu et les boissons
Envoyez les invitations
Organisez le transport et l’hébergement
Dernier essayage des tenues
Relancez les invités sans réponse
Faites le plan de table
Écrivez le déroulé et partagez-le avec ceux qui aident
Réglez les soldes et confirmez chaque prestataire
Préparez une trousse de secours
Reposez-vous et confiez votre téléphone à un proche
Remerciez les invités et les prestataires
Demandez les disponibilités de l’imam et réservez la cérémonie
Convenez du mahr
Confirmez le tuteur et les témoins
Vérifiez les heures de prière dans le déroulé
Réservez l’église et rencontrez le célébrant
Suivez la préparation au mariage
Choisissez les lectures et les chants
Répétez la cérémonie
Demandez une date et une heure favorables
Réservez le prêtre et revoyez les rites
Préparez le mehndi et le sangeet
Commandez le mandap et les guirlandes
Choisissez une date favorable
Préparez les cadeaux de fiançailles
Préparez la cérémonie du thé avec les deux familles
Préparez les enveloppes rouges`,
  de: `Über die Hochzeit sprechen, die Sie beide wollen
Budget festlegen und klären, wer was bezahlt
Eine erste Gästeliste schreiben
Orte ansehen und einen buchen
Datum mit beiden Familien festlegen
Caterer wählen und das Menü probieren
Foto und Video buchen
Kleid und Anzug suchen
Musik oder Moderation buchen
Stil, Blumen und Dekoration wählen
Den Termin ankündigen
Ringe aussuchen
Make-up und Haare buchen, mit Probetermin
Flitterwochen planen und buchen
Unterlagen für das Standesamt besorgen
Menü und Getränke festlegen
Einladungen verschicken
Fahrten und Übernachtungen regeln
Letzte Anprobe
Bei Gästen ohne Antwort nachfragen
Sitzplan erstellen
Ablauf des Tages schreiben und mit allen Helfern teilen
Offenes bezahlen und alle Dienstleister bestätigen
Notfallset packen
Ausruhen und das Handy jemandem anvertrauen
Gästen und Dienstleistern danken
Termin mit dem Imam klären und die Trauung buchen
Den Mahr vereinbaren
Vormund und Zeugen bestätigen
Gebetszeiten mit dem Ablauf abgleichen
Kirche reservieren und mit dem Pfarrer sprechen
Ehevorbereitung besuchen
Lesungen und Lieder wählen
Trauung proben
Um ein günstiges Datum bitten
Priester buchen und die Riten besprechen
Mehndi und Sangeet planen
Mandap und Girlanden bestellen
Ein günstiges Datum wählen
Verlobungsgeschenke vorbereiten
Teezeremonie mit beiden Familien planen
Rote Umschläge vorbereiten`,
  ar: `تحدثا عن الزفاف الذي تريدانه
اتفقا على الميزانية ومن يدفع ماذا
اكتبا قائمة ضيوف أولية
زورا القاعات واحجزا واحدة
حددا الموعد مع العائلتين
اختارا الضيافة وتذوقا القائمة
احجزا المصور ومصور الفيديو
ابحثا عن الفستان والبدلة
احجزا الموسيقى أو مقدم الحفل
اختارا الطابع والزهور والزينة
أعلنا موعد الزفاف
اختارا الخاتمين
احجزا المكياج والشعر مع تجربة
خططا لشهر العسل واحجزاه
اجمعا أوراق تسجيل الزواج
اعتمدا القائمة والمشروبات
أرسلا الدعوات
رتبا النقل والإقامة
القياس الأخير للملابس
اسألا من لم يرد من الضيوف
رتبا أماكن الجلوس
اكتبا برنامج اليوم وشاركاه مع كل من يساعد
ادفعا المتبقي وأكدا مع كل مورد
جهزا حقيبة طوارئ
استريحا وسلما الهاتف لشخص موثوق
اشكرا الضيوف والموردين
اسألا عن مواعيد المأذون واحجزا العقد
اتفقا على المهر
أكدا الولي والشهود
طابقا البرنامج مع أوقات الصلاة
احجزا الكنيسة وتحدثا مع الكاهن
احضرا دورة الإعداد للزواج
اختارا القراءات والترانيم
تدربا على المراسم
اطلبا موعدًا ميمونًا
احجزا الكاهن وراجعا الطقوس
خططا للحناء والسانغيت
اطلبا المانداب وأكاليل الزهور
اختارا تاريخًا ميمونًا
جهزا هدايا الخطوبة
خططا لمراسم الشاي مع العائلتين
جهزا المظاريف الحمراء`,
  hi: `आप दोनों कैसी शादी चाहते हैं, इस पर बात करें
बजट तय करें और कौन क्या देगा
मेहमानों की पहली सूची लिखें
जगहें देखें और एक बुक करें
दोनों परिवारों के साथ तारीख तय करें
कैटरर चुनें और खाना चखें
फ़ोटोग्राफ़र और वीडियोग्राफ़र बुक करें
दुल्हन और दूल्हे के कपड़े देखें
संगीत या संचालक बुक करें
शैली, फूल और सजावट चुनें
तारीख की सूचना भेजें
अंगूठियाँ चुनें
मेकअप और बाल बुक करें, एक ट्रायल के साथ
हनीमून की योजना बनाएँ और बुक करें
विवाह पंजीकरण के कागज़ जुटाएँ
खाने और पेय की सूची पक्की करें
निमंत्रण भेजें
आने-जाने और ठहरने का इंतज़ाम करें
कपड़ों की आख़िरी फ़िटिंग
जिन मेहमानों ने जवाब नहीं दिया, उनसे पूछें
बैठने की योजना बनाएँ
दिन का कार्यक्रम लिखें और मदद करने वालों को भेजें
बाकी भुगतान करें और हर वेंडर से पुष्टि करें
आपातकालीन किट तैयार करें
आराम करें और फ़ोन किसी भरोसेमंद को दें
मेहमानों और वेंडरों को धन्यवाद दें
क़ाज़ी का समय पूछें और निकाह बुक करें
मेहर तय करें
वली और गवाह पक्के करें
कार्यक्रम को नमाज़ के समय से मिलाएँ
चर्च बुक करें और पादरी से मिलें
विवाह-पूर्व कोर्स करें
पाठ और भजन चुनें
समारोह का अभ्यास करें
शुभ मुहूर्त निकलवाएँ
पंडित जी को बुक करें और रस्मों पर बात करें
मेहँदी और संगीत की योजना बनाएँ
मंडप और वरमाला का ऑर्डर दें
शुभ तारीख चुनें
सगाई के उपहार तैयार करें
दोनों परिवारों के साथ चाय की रस्म की योजना बनाएँ
लाल लिफ़ाफ़े तैयार करें`,
  zh: `聊聊两人想要的婚礼
商定预算和费用分担
列出第一份宾客名单
看场地并预订一处
与双方家人确定日期
选择餐饮并试菜
预订摄影和摄像
挑选婚纱和礼服
预订音乐或司仪
选定风格、花艺和布置
发出日期预告
挑选戒指
预订妆发并安排试妆
规划并预订蜜月
备齐结婚登记材料
确定菜单和酒水
发送请柬
安排交通和住宿
最后一次试穿
询问尚未回复的宾客
安排座位
写好当天流程并发给帮忙的人
付清余款并与所有商家确认
准备应急包
好好休息，把手机交给信任的人
感谢宾客和商家
询问证婚人时间并预订仪式
商定聘礼（Mahr）
确认监护人和证人
对照礼拜时间安排流程
预订教堂并与牧师沟通
参加婚前辅导
选择经文和诗歌
彩排仪式
请人择吉日良辰
预约祭司并商量仪式
筹备曼海蒂和歌舞之夜
订制曼达普和花环
选择良辰吉日
准备聘礼
与双方家人安排敬茶
准备红包`,
  ja: `二人が望む結婚式について話し合う
予算と費用の分担を決める
最初の招待客リストを書く
会場を見学して予約する
両家と日取りを決める
料理を選び、試食する
写真と動画の撮影を予約する
ドレスとスーツを探す
音楽や司会を予約する
雰囲気、花、装飾を決める
日取りを知らせる
指輪を選ぶ
ヘアメイクを予約し、リハーサルをする
新婚旅行を計画して予約する
婚姻届の書類をそろえる
料理と飲み物を確定する
招待状を送る
交通と宿泊を手配する
衣装の最終試着
返事のないゲストに確認する
席次を決める
当日の進行表を書き、手伝う人と共有する
残金を支払い、各業者に最終確認する
緊急用セットを用意する
休息をとり、スマホは信頼できる人に預ける
ゲストと業者にお礼を伝える
イマームの予定を聞き、式を予約する
マフル（婚資）を決める
後見人と証人を確認する
礼拝の時刻と進行を合わせる
教会を予約し、牧師や神父と話す
結婚準備講座を受ける
朗読と聖歌を選ぶ
式のリハーサルをする
吉日と時刻を占ってもらう
司祭を予約し、儀式を確認する
メヘンディとサンギートを計画する
マンダップと花輪を注文する
吉日を選ぶ
結納の品を用意する
両家とのお茶の儀を計画する
ご祝儀袋（紅包）を用意する`,
  ko: `두 사람이 원하는 결혼식을 이야기하기
예산과 비용 분담 정하기
첫 하객 명단 작성하기
예식장을 둘러보고 예약하기
양가와 날짜 정하기
케이터링을 고르고 시식하기
사진과 영상 촬영 예약하기
드레스와 예복 알아보기
음악이나 사회자 예약하기
분위기, 꽃, 장식 정하기
날짜 미리 알리기
반지 고르기
메이크업과 헤어를 예약하고 리허설하기
신혼여행 계획하고 예약하기
혼인신고 서류 준비하기
메뉴와 음료 확정하기
청첩장 보내기
교통과 숙소 준비하기
예복 최종 가봉
답이 없는 하객에게 확인하기
좌석 배치 정하기
당일 일정을 써서 돕는 사람들과 공유하기
잔금을 치르고 모든 업체에 확인하기
비상용품 챙기기
푹 쉬고 휴대폰은 믿는 사람에게 맡기기
하객과 업체에 감사 인사하기
이맘의 일정을 묻고 예식 예약하기
마흐르 정하기
후견인과 증인 확인하기
기도 시간과 일정 맞추기
교회나 성당을 예약하고 주례와 이야기하기
혼인 교육 받기
성경 구절과 성가 고르기
예식 리허설하기
길일과 시간 받기
사제를 예약하고 의식 상의하기
메헨디와 상기트 준비하기
만다프와 화환 주문하기
길일 고르기
예물 준비하기
양가와 차 의식 준비하기
홍바오 봉투 준비하기`,
};

/** Customs of the archipelago, offered only in the languages whose speakers keep them. */
const LOCAL: Partial<Record<Locale, string>> = {
  en: `Plan the siraman
Book the paes make-up artist
Prepare the seserahan
Rehearse the panggih
Plan the siraman and ngeuyeuk seureuh
Book the siger make-up artist
Prepare the seserahan
Prepare the saweran and huap lingkung
Settle the manjapuik marapulai with both families
Rent the suntiang and the outfits
Plan the malam bainai
Order the pelaminan
Hold the marhata sinamot
Order the ulos for the family
Invite the hula-hula, dongan tubu and boru
Book the gondang or traditional music`,
  id: `Rencanakan siraman
Pesan perias paes
Siapkan seserahan
Latihan prosesi panggih
Rencanakan siraman dan ngeuyeuk seureuh
Pesan perias siger
Siapkan seserahan
Siapkan saweran dan huap lingkung
Sepakati manjapuik marapulai dengan kedua keluarga
Sewa suntiang dan baju adat
Rencanakan malam bainai
Pesan pelaminan
Adakan marhata sinamot
Pesan ulos untuk keluarga
Undang hula-hula, dongan tubu, dan boru
Pesan gondang atau musik adat`,
  ms: `Rancang siraman
Tempah jurusolek paes
Sediakan seserahan
Raptai upacara panggih
Rancang siraman dan ngeuyeuk seureuh
Tempah jurusolek siger
Sediakan seserahan
Sediakan saweran dan huap lingkung
Tetapkan manjapuik marapulai dengan kedua-dua keluarga
Sewa suntiang dan pakaian adat
Rancang malam bainai
Tempah pelamin
Adakan marhata sinamot
Tempah ulos untuk keluarga
Jemput hula-hula, dongan tubu dan boru
Tempah gondang atau muzik adat`,
};

const SHARED_CUSTOMS = 4;
const keysOf = (customs: readonly PlanCustom[]) => customs.flatMap((custom) => Object.keys(CUSTOM_TASKS[custom])) as PlanTaskKey[];
const COMMON_KEYS = [...(Object.keys(COMMON_TASKS) as PlanTaskKey[]), ...keysOf(PLAN_CUSTOMS.slice(0, SHARED_CUSTOMS))];
const LOCAL_KEYS = keysOf(PLAN_CUSTOMS.slice(SHARED_CUSTOMS));

const named = (keys: readonly PlanTaskKey[], text: string) => {
  const lines = text.split("\n");
  return keys.map((key, index) => [key, lines[index] ?? key] as const);
};

/** What a new task is called, in the language of the person who makes the plan. */
export const planTaskNames = (locale: Locale): Record<PlanTaskKey, string> => Object.fromEntries([...named(COMMON_KEYS, COMMON[locale]), ...named(LOCAL_KEYS, LOCAL[locale] ?? LOCAL.en ?? "")]) as Record<PlanTaskKey, string>;

/** The customs on offer in a language. */
export const customsFor = (locale: Locale): readonly PlanCustom[] => (LOCAL[locale] ? PLAN_CUSTOMS : PLAN_CUSTOMS.slice(0, SHARED_CUSTOMS));
