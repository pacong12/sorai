import type { PlanCategory, PlanCustom } from "../domain/planner";
import type { Locale } from "./locales";

/** T-122: the wedding planner, on its own screens and on its public page. One line per key, in this order; {n} and {t} are filled in. */
const KEYS = [
  "planner", "intro", "newPlan", "planName", "eventOn", "dateLater", "currency", "customs", "customsHint", "create",
  "daysLeft", "today", "daysAgo", "noDate", "overview", "checklist", "budget", "vendors", "people", "settings",
  "progress", "nextTasks", "nextPayments", "noTasks", "noPayments", "guests", "coming", "waiting", "connect", "connectHint", "makeInvite", "none",
  "task", "addTask", "editTask", "due", "note", "late", "anyTime", "addCustom",
  "totalBudget", "booked", "paid", "left", "over", "planned", "envelopesIntro", "setAmount",
  "addVendor", "editVendor", "vendorName", "category", "phone", "candidate", "isBooked", "price", "vendorsIntro", "noVendors",
  "addPayment", "editPayment", "paymentLabel", "amount", "paidOn", "markPaid",
  "helpersIntro", "helpers", "makeLink", "newLink", "closeLink", "seesMoney", "leave", "remind", "joinTitle", "joinIntro", "join", "deletePlan",
  "pageTitle", "pageIntro", "featureTasks", "featureTasksText", "featureBudget", "featureBudgetText", "featureTogether", "featureTogetherText", "featureGuests", "featureGuestsText", "start", "listTitle", "before", "after",
] as const;
type Key = (typeof KEYS)[number];
const CATEGORY_ORDER = ["venue", "catering", "decor", "attire", "makeup", "photo", "music", "ceremony", "rings", "invitations", "gifts", "transport", "honeymoon", "other"] as const satisfies readonly PlanCategory[];
const CUSTOM_ORDER = ["muslim", "christian", "hindu", "chinese", "javanese", "sundanese", "minang", "batak"] as const satisfies readonly PlanCustom[];

export type PlannerTexts = Record<Key, string> & { categories: Record<PlanCategory, string>; customNames: Record<PlanCustom, string> };

const LINES: Record<Locale, string> = {
  en: `Wedding planner
Tasks, budget and vendors in one place. It is free, and you do not need an invitation yet.
New plan
Name of the plan
Wedding date
No date yet? You can set it later.
Currency
Customs to include
We add the tasks that belong to them. You can change everything.
Make the plan
{n} days to go
Today is the day
{n} days ago
No date yet
Overview
Checklist
Budget
Vendors
People
Settings
{n} of {t} tasks done
Up next
Payments coming up
Nothing left to do.
No open payments.
Guests
Coming
No answer yet
Connected invitation
The answers of its guests are counted here.
Create an invitation
None
Task
Add task
Edit task
Do before
Note
Overdue
No date
Add tasks for a custom
Total budget
Booked
Paid
Left
Over budget
Planned
Divide the budget over what you need. The bar shows what is booked.
Set amount
Add vendor
Edit vendor
Name
Category
Phone or WhatsApp
Considering
Booked
Price
Compare who you are considering, and keep the price and the payments of who you book.
No vendors yet.
Add payment
Edit payment
What it is for
Amount
Paid on
Mark as paid
Share the link with your partner, family or organizer. They can work on the tasks and see the vendors. You choose who sees amounts.
Who helps
Make a link
Make a new link
Turn off the link
Sees amounts
Leave the plan
Email me 7, 3 and 1 days before a payment is due
Help with {t}
{n} asks you to help with the plan.
Join
Delete plan
Free wedding planner: checklist, budget and vendors
A checklist that counts back from your date, a budget you can keep, and one place for every vendor and payment. Free, in 12 languages.
A checklist that fits your date
Every task gets its own day, also when the wedding is only a few months away. Add Muslim, Christian, Hindu or Chinese customs.
A budget without surprises
See what is planned, booked and paid. We email you 7, 3 and 1 days before a payment is due.
Plan it together
Share one link with your partner, family or organizer. You choose who sees the amounts.
Your guests are counted
Connect your Wrenletters invitation and see how many people are coming.
Start your plan
The wedding checklist
{n} before
After the wedding
Venue|Food and drinks|Decoration|Outfits|Make-up and hair|Photo and video|Music and host|Ceremony|Rings|Invitations|Gifts|Transport|Honeymoon|Other
Muslim|Christian|Hindu|Chinese|Javanese|Sundanese|Minang|Batak`,
  id: `Perencana pernikahan
Tugas, anggaran, dan vendor di satu tempat. Gratis, dan belum perlu punya undangan.
Rencana baru
Nama rencana
Tanggal pernikahan
Belum ada tanggal? Bisa diisi nanti.
Mata uang
Adat dan agama
Tugas yang sesuai ikut ditambahkan. Semuanya bisa Anda ubah.
Buat rencana
{n} hari lagi
Hari ini harinya
{n} hari yang lalu
Belum ada tanggal
Ringkasan
Daftar tugas
Anggaran
Vendor
Tim
Pengaturan
{n} dari {t} tugas selesai
Berikutnya
Pembayaran terdekat
Semua tugas sudah selesai.
Tidak ada tagihan terbuka.
Tamu
Hadir
Belum menjawab
Undangan yang terhubung
Jawaban tamunya dihitung di sini.
Buat undangan
Tidak ada
Tugas
Tambah tugas
Ubah tugas
Selesaikan sebelum
Catatan
Terlambat
Tanpa tanggal
Tambah tugas adat atau agama
Total anggaran
Sudah dipesan
Sudah dibayar
Sisa
Melebihi anggaran
Rencana
Bagi anggaran sesuai kebutuhan. Garisnya menunjukkan yang sudah dipesan.
Atur jumlah
Tambah vendor
Ubah vendor
Nama
Kategori
Telepon atau WhatsApp
Dipertimbangkan
Dipesan
Harga
Bandingkan yang sedang dipertimbangkan, lalu simpan harga dan pembayaran yang jadi dipesan.
Belum ada vendor.
Tambah pembayaran
Ubah pembayaran
Untuk apa
Jumlah
Dibayar tanggal
Tandai lunas
Bagikan link ke pasangan, keluarga, atau WO. Mereka bisa mengerjakan tugas dan melihat vendor. Anda yang menentukan siapa boleh melihat nominal.
Yang membantu
Buat link
Buat link baru
Matikan link
Boleh lihat nominal
Keluar dari rencana
Kirim email 7, 3, dan 1 hari sebelum pembayaran jatuh tempo
Bantu {t}
{n} mengajak Anda membantu rencana ini.
Gabung
Hapus rencana
Perencana pernikahan gratis: checklist, anggaran, dan vendor
Checklist yang dihitung mundur dari tanggal Anda, anggaran yang terjaga, dan satu tempat untuk semua vendor dan pembayaran. Gratis, dalam 12 bahasa.
Checklist sesuai tanggal Anda
Setiap tugas punya harinya sendiri, juga kalau pernikahan tinggal beberapa bulan. Bisa ditambah tugas akad, pemberkatan, serta adat Jawa, Sunda, Minang, dan Batak.
Anggaran tanpa kejutan
Lihat yang direncanakan, dipesan, dan dibayar. Kami kirim email 7, 3, dan 1 hari sebelum jatuh tempo.
Rencanakan bersama
Bagikan satu link ke pasangan, keluarga, atau WO. Anda yang menentukan siapa boleh melihat nominal.
Tamu ikut terhitung
Hubungkan undangan Wrenletters Anda dan lihat berapa orang yang akan hadir.
Mulai rencana Anda
Checklist persiapan pernikahan
{n} sebelumnya
Setelah pernikahan
Tempat|Makanan dan minuman|Dekorasi|Busana|Rias dan rambut|Foto dan video|Musik dan MC|Upacara|Cincin|Undangan|Hadiah dan seserahan|Transportasi|Bulan madu|Lainnya
Islam|Kristen dan Katolik|Hindu|Tionghoa|Jawa|Sunda|Minang|Batak`,
  ms: `Perancang perkahwinan
Tugasan, bajet dan vendor di satu tempat. Percuma, dan anda belum perlukan jemputan.
Pelan baharu
Nama pelan
Tarikh perkahwinan
Belum ada tarikh? Boleh diisi kemudian.
Mata wang
Adat dan agama
Tugasan yang berkaitan akan ditambah. Semuanya boleh diubah.
Buat pelan
{n} hari lagi
Hari ini harinya
{n} hari lalu
Belum ada tarikh
Ringkasan
Senarai tugasan
Bajet
Vendor
Pasukan
Tetapan
{n} daripada {t} tugasan selesai
Seterusnya
Bayaran akan datang
Semua tugasan sudah selesai.
Tiada bayaran tertunggak.
Tetamu
Hadir
Belum menjawab
Jemputan yang disambungkan
Jawapan tetamunya dikira di sini.
Buat jemputan
Tiada
Tugasan
Tambah tugasan
Ubah tugasan
Siapkan sebelum
Nota
Lewat
Tiada tarikh
Tambah tugasan adat atau agama
Jumlah bajet
Sudah ditempah
Sudah dibayar
Baki
Melebihi bajet
Dirancang
Bahagikan bajet mengikut keperluan. Bar menunjukkan yang sudah ditempah.
Tetapkan jumlah
Tambah vendor
Ubah vendor
Nama
Kategori
Telefon atau WhatsApp
Dipertimbangkan
Ditempah
Harga
Bandingkan yang dipertimbangkan, dan simpan harga serta bayaran yang ditempah.
Belum ada vendor.
Tambah bayaran
Ubah bayaran
Untuk apa
Jumlah
Dibayar pada
Tanda sudah dibayar
Kongsi pautan dengan pasangan, keluarga atau perancang. Mereka boleh membuat tugasan dan melihat vendor. Anda tentukan siapa boleh melihat jumlah wang.
Yang membantu
Buat pautan
Buat pautan baharu
Matikan pautan
Boleh lihat jumlah wang
Keluar daripada pelan
E-mel saya 7, 3 dan 1 hari sebelum bayaran perlu dibuat
Bantu {t}
{n} mengajak anda membantu pelan ini.
Sertai
Padam pelan
Perancang perkahwinan percuma: senarai semak, bajet dan vendor
Senarai semak yang dikira dari tarikh anda, bajet yang terjaga, dan satu tempat untuk semua vendor dan bayaran. Percuma, dalam 12 bahasa.
Senarai semak mengikut tarikh anda
Setiap tugasan ada harinya sendiri, walaupun majlis tinggal beberapa bulan. Tambah adat Islam, Kristian, Hindu atau Cina.
Bajet tanpa kejutan
Lihat yang dirancang, ditempah dan dibayar. Kami e-mel 7, 3 dan 1 hari sebelum bayaran perlu dibuat.
Rancang bersama
Kongsi satu pautan dengan pasangan, keluarga atau perancang. Anda tentukan siapa melihat jumlah wang.
Tetamu turut dikira
Sambungkan jemputan Wrenletters anda dan lihat berapa orang akan hadir.
Mulakan pelan anda
Senarai semak perkahwinan
{n} sebelumnya
Selepas perkahwinan
Tempat|Makanan dan minuman|Hiasan|Pakaian|Solekan dan rambut|Foto dan video|Muzik dan pengacara|Upacara|Cincin|Jemputan|Hadiah dan hantaran|Pengangkutan|Bulan madu|Lain-lain
Islam|Kristian|Hindu|Cina|Jawa|Sunda|Minang|Batak`,
  es: `Organizador de bodas
Tareas, presupuesto y proveedores en un solo lugar. Es gratis y aún no necesitas una invitación.
Nuevo plan
Nombre del plan
Fecha de la boda
¿Sin fecha? Puedes ponerla después.
Moneda
Costumbres que incluir
Añadimos sus tareas. Puedes cambiarlo todo.
Crear el plan
Faltan {n} días
Hoy es el día
Hace {n} días
Sin fecha
Resumen
Tareas
Presupuesto
Proveedores
Personas
Ajustes
{n} de {t} tareas hechas
Lo siguiente
Próximos pagos
No queda nada por hacer.
No hay pagos pendientes.
Invitados
Asisten
Sin respuesta
Invitación conectada
Las respuestas de sus invitados se cuentan aquí.
Crear una invitación
Ninguna
Tarea
Añadir tarea
Editar tarea
Hacer antes del
Nota
Atrasada
Sin fecha
Añadir tareas de una costumbre
Presupuesto total
Reservado
Pagado
Queda
Por encima del presupuesto
Previsto
Reparte el presupuesto según lo que necesitas. La barra muestra lo reservado.
Fijar importe
Añadir proveedor
Editar proveedor
Nombre
Categoría
Teléfono o WhatsApp
En estudio
Reservado
Precio
Compara a quienes estás valorando y guarda el precio y los pagos de quienes reserves.
Aún no hay proveedores.
Añadir pago
Editar pago
Concepto
Importe
Pagado el
Marcar como pagado
Comparte el enlace con tu pareja, familia u organizador. Pueden trabajar en las tareas y ver a los proveedores. Tú eliges quién ve los importes.
Quién ayuda
Crear enlace
Crear otro enlace
Desactivar el enlace
Ve los importes
Salir del plan
Avisarme por correo 7, 3 y 1 días antes de cada pago
Ayuda con {t}
{n} te pide ayuda con el plan.
Unirme
Eliminar plan
Organizador de bodas gratis: tareas, presupuesto y proveedores
Una lista de tareas que cuenta hacia atrás desde tu fecha, un presupuesto que se cumple y un lugar para cada proveedor y pago. Gratis, en 12 idiomas.
Una lista a la medida de tu fecha
Cada tarea tiene su día, aunque falten pocos meses. Añade costumbres musulmanas, cristianas, hindúes o chinas.
Un presupuesto sin sorpresas
Mira lo previsto, lo reservado y lo pagado. Te avisamos por correo 7, 3 y 1 días antes de cada pago.
Organicen todo juntos
Comparte un enlace con tu pareja, familia u organizador. Tú eliges quién ve los importes.
Tus invitados, contados
Conecta tu invitación de Wrenletters y mira cuántas personas asisten.
Empieza tu plan
La lista de tareas de la boda
{n} antes
Después de la boda
Lugar|Comida y bebida|Decoración|Ropa|Maquillaje y peinado|Foto y vídeo|Música y presentador|Ceremonia|Anillos|Invitaciones|Regalos|Transporte|Luna de miel|Otros
Musulmana|Cristiana|Hindú|China|Javanesa|Sundanesa|Minang|Batak`,
  pt: `Organizador de casamento
Tarefas, orçamento e fornecedores em um só lugar. É grátis, e você ainda não precisa de um convite.
Novo plano
Nome do plano
Data do casamento
Sem data? Você pode definir depois.
Moeda
Costumes a incluir
Acrescentamos as tarefas deles. Você pode mudar tudo.
Criar o plano
Faltam {n} dias
Hoje é o dia
Há {n} dias
Sem data
Resumo
Tarefas
Orçamento
Fornecedores
Pessoas
Configurações
{n} de {t} tarefas feitas
A seguir
Próximos pagamentos
Não falta fazer nada.
Nenhum pagamento em aberto.
Convidados
Vêm
Sem resposta
Convite conectado
As respostas dos convidados são contadas aqui.
Criar um convite
Nenhum
Tarefa
Adicionar tarefa
Editar tarefa
Fazer até
Observação
Atrasada
Sem data
Adicionar tarefas de um costume
Orçamento total
Reservado
Pago
Resta
Acima do orçamento
Previsto
Divida o orçamento conforme a necessidade. A barra mostra o que já foi reservado.
Definir valor
Adicionar fornecedor
Editar fornecedor
Nome
Categoria
Telefone ou WhatsApp
Em análise
Reservado
Preço
Compare quem você está avaliando e guarde o preço e os pagamentos de quem reservar.
Nenhum fornecedor ainda.
Adicionar pagamento
Editar pagamento
Referente a
Valor
Pago em
Marcar como pago
Compartilhe o link com seu par, a família ou o cerimonial. Eles podem cuidar das tarefas e ver os fornecedores. Você escolhe quem vê os valores.
Quem ajuda
Criar link
Criar outro link
Desativar o link
Vê os valores
Sair do plano
Enviar e-mail 7, 3 e 1 dias antes de cada pagamento
Ajudar com {t}
{n} pede sua ajuda com o plano.
Participar
Excluir plano
Organizador de casamento grátis: tarefas, orçamento e fornecedores
Uma lista que conta de trás para frente a partir da sua data, um orçamento sob controle e um lugar para cada fornecedor e pagamento. Grátis, em 12 idiomas.
Uma lista que cabe na sua data
Cada tarefa tem seu dia, mesmo que faltem poucos meses. Acrescente costumes muçulmanos, cristãos, hindus ou chineses.
Um orçamento sem surpresas
Veja o previsto, o reservado e o pago. Avisamos por e-mail 7, 3 e 1 dias antes de cada pagamento.
Planejem juntos
Compartilhe um link com seu par, a família ou o cerimonial. Você escolhe quem vê os valores.
Seus convidados contados
Conecte seu convite da Wrenletters e veja quantas pessoas vêm.
Comece seu plano
A lista de tarefas do casamento
{n} antes
Depois do casamento
Local|Comida e bebida|Decoração|Roupas|Maquiagem e cabelo|Foto e vídeo|Música e apresentação|Cerimônia|Alianças|Convites|Presentes|Transporte|Lua de mel|Outros
Muçulmano|Cristão|Hindu|Chinês|Javanês|Sundanês|Minang|Batak`,
  fr: `Organisateur de mariage
Tâches, budget et prestataires au même endroit. C’est gratuit, et l’invitation peut attendre.
Nouveau projet
Nom du projet
Date du mariage
Pas encore de date ? Vous pourrez l’ajouter plus tard.
Devise
Coutumes à inclure
Nous ajoutons leurs tâches. Tout reste modifiable.
Créer le projet
Plus que {n} jours
C’est aujourd’hui
Il y a {n} jours
Pas encore de date
Aperçu
Tâches
Budget
Prestataires
Personnes
Réglages
{n} tâches faites sur {t}
À suivre
Prochains paiements
Il ne reste rien à faire.
Aucun paiement en attente.
Invités
Présents
Sans réponse
Invitation reliée
Les réponses de ses invités sont comptées ici.
Créer une invitation
Aucune
Tâche
Ajouter une tâche
Modifier la tâche
À faire avant le
Note
En retard
Sans date
Ajouter les tâches d’une coutume
Budget total
Réservé
Payé
Reste
Budget dépassé
Prévu
Répartissez le budget selon vos besoins. La barre montre ce qui est réservé.
Fixer le montant
Ajouter un prestataire
Modifier le prestataire
Nom
Catégorie
Téléphone ou WhatsApp
À l’étude
Réservé
Prix
Comparez ceux que vous envisagez, et gardez le prix et les paiements de ceux que vous réservez.
Pas encore de prestataire.
Ajouter un paiement
Modifier le paiement
Objet
Montant
Payé le
Marquer comme payé
Partagez le lien avec votre moitié, la famille ou l’organisateur. Ils peuvent s’occuper des tâches et voir les prestataires. Vous choisissez qui voit les montants.
Qui aide
Créer un lien
Créer un autre lien
Désactiver le lien
Voit les montants
Quitter le projet
M’écrire 7, 3 et 1 jours avant chaque paiement
Aider pour {t}
{n} vous demande de l’aide pour ce projet.
Participer
Supprimer le projet
Organisateur de mariage gratuit : tâches, budget et prestataires
Une liste qui compte à rebours depuis votre date, un budget tenu et un seul endroit pour chaque prestataire et paiement. Gratuit, en 12 langues.
Une liste à la mesure de votre date
Chaque tâche a son jour, même s’il ne reste que quelques mois. Ajoutez des coutumes musulmanes, chrétiennes, hindoues ou chinoises.
Un budget sans surprise
Voyez le prévu, le réservé et le payé. Nous vous écrivons 7, 3 et 1 jours avant chaque paiement.
Préparez-le ensemble
Partagez un lien avec votre moitié, la famille ou l’organisateur. Vous choisissez qui voit les montants.
Vos invités sont comptés
Reliez votre invitation Wrenletters et voyez combien de personnes viennent.
Commencer
La liste des préparatifs du mariage
{n} avant
Après le mariage
Lieu|Repas et boissons|Décoration|Tenues|Maquillage et coiffure|Photo et vidéo|Musique et animation|Cérémonie|Alliances|Invitations|Cadeaux|Transport|Voyage de noces|Autre
Musulmane|Chrétienne|Hindoue|Chinoise|Javanaise|Sundanaise|Minang|Batak`,
  de: `Hochzeitsplaner
Aufgaben, Budget und Dienstleister an einem Ort. Kostenlos, und eine Einladung brauchen Sie noch nicht.
Neuer Plan
Name des Plans
Hochzeitsdatum
Noch kein Datum? Sie können es später eintragen.
Währung
Bräuche
Wir fügen die passenden Aufgaben hinzu. Alles lässt sich ändern.
Plan erstellen
Noch {n} Tage
Heute ist es so weit
Vor {n} Tagen
Noch kein Datum
Übersicht
Aufgaben
Budget
Dienstleister
Personen
Einstellungen
{n} von {t} Aufgaben erledigt
Als Nächstes
Anstehende Zahlungen
Es ist nichts mehr zu tun.
Keine offenen Zahlungen.
Gäste
Kommen
Noch keine Antwort
Verbundene Einladung
Die Antworten der Gäste werden hier gezählt.
Einladung erstellen
Keine
Aufgabe
Aufgabe hinzufügen
Aufgabe bearbeiten
Erledigen bis
Notiz
Überfällig
Ohne Datum
Aufgaben eines Brauchs hinzufügen
Gesamtbudget
Gebucht
Bezahlt
Übrig
Über dem Budget
Geplant
Teilen Sie das Budget auf. Der Balken zeigt, was gebucht ist.
Betrag festlegen
Dienstleister hinzufügen
Dienstleister bearbeiten
Name
Kategorie
Telefon oder WhatsApp
In Auswahl
Gebucht
Preis
Vergleichen Sie Ihre Auswahl und halten Sie Preis und Zahlungen der Gebuchten fest.
Noch keine Dienstleister.
Zahlung hinzufügen
Zahlung bearbeiten
Wofür
Betrag
Bezahlt am
Als bezahlt markieren
Teilen Sie den Link mit Partner, Familie oder Planer. Alle Helfer können Aufgaben bearbeiten und Dienstleister sehen. Sie entscheiden, wer Beträge sieht.
Wer hilft
Link erstellen
Neuen Link erstellen
Link abschalten
Sieht Beträge
Plan verlassen
7 Tage, 3 Tage und 1 Tag vor einer Zahlung per E-Mail erinnern
Hilfe bei {t}
{n} bittet Sie um Hilfe bei diesem Plan.
Mitmachen
Plan löschen
Kostenloser Hochzeitsplaner: Checkliste, Budget und Dienstleister
Eine Checkliste, die von Ihrem Datum zurückzählt, ein Budget, das hält, und ein Ort für alle Dienstleister und Zahlungen. Kostenlos, in 12 Sprachen.
Eine Checkliste passend zu Ihrem Datum
Jede Aufgabe bekommt ihren Tag, auch wenn nur wenige Monate bleiben. Ergänzen Sie muslimische, christliche, hinduistische oder chinesische Bräuche.
Ein Budget ohne Überraschungen
Sehen Sie, was geplant, gebucht und bezahlt ist. Wir schreiben Ihnen 7 Tage, 3 Tage und 1 Tag vor jeder Zahlung.
Gemeinsam planen
Teilen Sie einen Link mit Partner, Familie oder Planer. Sie entscheiden, wer Beträge sieht.
Ihre Gäste werden gezählt
Verbinden Sie Ihre Wrenletters-Einladung und sehen Sie, wie viele kommen.
Plan beginnen
Die Hochzeits-Checkliste
{n} vorher
Nach der Hochzeit
Ort|Essen und Getränke|Dekoration|Kleidung|Make-up und Haare|Foto und Video|Musik und Moderation|Trauung|Ringe|Einladungen|Geschenke|Transport|Flitterwochen|Sonstiges
Muslimisch|Christlich|Hinduistisch|Chinesisch|Javanisch|Sundanesisch|Minang|Batak`,
  ar: `مخطط الزفاف
المهام والميزانية والموردون في مكان واحد. مجاني، ولا تحتاج إلى دعوة بعد.
خطة جديدة
اسم الخطة
تاريخ الزفاف
لا يوجد تاريخ بعد؟ يمكنك تحديده لاحقًا.
العملة
العادات المطلوبة
نضيف المهام الخاصة بها، ويمكنك تغيير كل شيء.
إنشاء الخطة
الأيام المتبقية: {n}
اليوم هو اليوم الموعود
مضى من الأيام: {n}
لا يوجد تاريخ بعد
نظرة عامة
قائمة المهام
الميزانية
الموردون
الأشخاص
الإعدادات
أُنجز {n} من {t} من المهام
التالي
الدفعات القادمة
لم يبق شيء.
لا توجد دفعات مفتوحة.
الضيوف
سيحضرون
لم يردوا بعد
الدعوة المرتبطة
تُحتسب ردود ضيوفها هنا.
إنشاء دعوة
لا شيء
المهمة
إضافة مهمة
تعديل المهمة
تُنجز قبل
ملاحظة
متأخرة
بلا تاريخ
إضافة مهام عادة
إجمالي الميزانية
محجوز
مدفوع
المتبقي
تجاوز الميزانية
مخطط
وزّع الميزانية على ما تحتاجه. يوضح الشريط ما حُجز.
تحديد المبلغ
إضافة مورد
تعديل المورد
الاسم
الفئة
الهاتف أو واتساب
قيد الدراسة
محجوز
السعر
قارن بين من تفكر بهم، واحفظ سعر ودفعات من تحجزه.
لا يوجد موردون بعد.
إضافة دفعة
تعديل الدفعة
الغرض
المبلغ
تاريخ الدفع
وضع علامة مدفوع
شارك الرابط مع شريكك أو عائلتك أو المنظم. يمكنهم إنجاز المهام ورؤية الموردين، وأنت تختار من يرى المبالغ.
من يساعد
إنشاء رابط
إنشاء رابط جديد
إيقاف الرابط
يرى المبالغ
مغادرة الخطة
راسلني قبل موعد الدفع بـ 7 و3 أيام ويوم واحد
المساعدة في {t}
{n} يطلب مساعدتك في هذه الخطة.
انضمام
حذف الخطة
مخطط زفاف مجاني: المهام والميزانية والموردون
قائمة مهام تُحسب رجوعًا من تاريخك، وميزانية مضبوطة، ومكان واحد لكل مورد ودفعة. مجاني وبـ 12 لغة.
قائمة تناسب تاريخك
لكل مهمة يومها، حتى إن بقيت أشهر قليلة. أضف عادات إسلامية أو مسيحية أو هندوسية أو صينية.
ميزانية بلا مفاجآت
اطلع على المخطط والمحجوز والمدفوع. نراسلك قبل موعد الدفع بـ 7 و3 أيام ويوم واحد.
خططوا معًا
شارك رابطًا واحدًا مع شريكك أو عائلتك أو المنظم، واختر من يرى المبالغ.
ضيوفك محسوبون
اربط دعوتك من Wrenletters لترى عدد الحاضرين.
ابدأ خطتك
قائمة مهام الزفاف
قبل الزفاف: {n}
بعد الزفاف
المكان|الطعام والشراب|الزينة|الملابس|المكياج والشعر|التصوير والفيديو|الموسيقى والتقديم|المراسم|الخواتم|الدعوات|الهدايا|النقل|شهر العسل|أخرى
إسلامية|مسيحية|هندوسية|صينية|جاوية|سوندانية|مينانغ|باتاك`,
  hi: `शादी का प्लानर
काम, बजट और वेंडर एक ही जगह। यह मुफ़्त है और अभी निमंत्रण की ज़रूरत नहीं।
नई योजना
योजना का नाम
शादी की तारीख
तारीख तय नहीं? बाद में डाल सकते हैं।
मुद्रा
शामिल रीति-रिवाज
उनसे जुड़े काम जोड़ दिए जाते हैं। सब कुछ बदला जा सकता है।
योजना बनाएँ
{n} दिन बाकी
आज वह दिन है
{n} दिन पहले
तारीख तय नहीं
सारांश
कामों की सूची
बजट
वेंडर
लोग
सेटिंग
{t} में से {n} काम पूरे
आगे क्या है
आने वाले भुगतान
कोई काम बाकी नहीं।
कोई भुगतान बाकी नहीं।
मेहमान
आ रहे हैं
जवाब नहीं आया
जुड़ा हुआ निमंत्रण
इसके मेहमानों के जवाब यहाँ गिने जाते हैं।
निमंत्रण बनाएँ
कोई नहीं
काम
काम जोड़ें
काम बदलें
इससे पहले करें
नोट
देर हो गई
तारीख नहीं
किसी रिवाज के काम जोड़ें
कुल बजट
बुक किया
चुकाया
बचा
बजट से ज़्यादा
तय राशि
बजट को ज़रूरत के हिसाब से बाँटें। पट्टी बताती है कि कितना बुक हो चुका है।
राशि तय करें
वेंडर जोड़ें
वेंडर बदलें
नाम
श्रेणी
फ़ोन या WhatsApp
विचार में
बुक किया
कीमत
जिन पर विचार है उनकी तुलना करें, और जिन्हें बुक करें उनकी कीमत और भुगतान यहाँ रखें।
अभी कोई वेंडर नहीं।
भुगतान जोड़ें
भुगतान बदलें
किस लिए
राशि
चुकाने की तारीख
चुकाया हुआ मानें
लिंक अपने साथी, परिवार या आयोजक को भेजें। वे काम कर सकते हैं और वेंडर देख सकते हैं। राशि कौन देखे, यह आप चुनते हैं।
कौन मदद करता है
लिंक बनाएँ
नया लिंक बनाएँ
लिंक बंद करें
राशि देख सकते हैं
योजना छोड़ें
भुगतान से 7, 3 और 1 दिन पहले मुझे ईमेल करें
{t} में मदद
{n} ने इस योजना में आपकी मदद माँगी है।
जुड़ें
योजना हटाएँ
मुफ़्त शादी प्लानर: काम, बजट और वेंडर
आपकी तारीख से पीछे गिनती करने वाली सूची, काबू में बजट, और हर वेंडर व भुगतान एक जगह। मुफ़्त, 12 भाषाओं में।
आपकी तारीख के हिसाब से सूची
हर काम का अपना दिन होता है, चाहे शादी में कुछ ही महीने हों। मुस्लिम, ईसाई, हिंदू या चीनी रिवाज जोड़ें।
बजट में कोई अचानक खर्च नहीं
देखें क्या तय, बुक और चुकाया गया है। भुगतान से 7, 3 और 1 दिन पहले हम ईमेल करते हैं।
मिलकर योजना बनाएँ
एक लिंक अपने साथी, परिवार या आयोजक को भेजें। राशि कौन देखे, यह आप चुनते हैं।
मेहमानों की गिनती
अपना Wrenletters निमंत्रण जोड़ें और देखें कितने लोग आ रहे हैं।
अपनी योजना शुरू करें
शादी की तैयारी की सूची
{n} पहले
शादी के बाद
जगह|खाना और पेय|सजावट|कपड़े|मेकअप और बाल|फ़ोटो और वीडियो|संगीत और संचालन|समारोह|अंगूठियाँ|निमंत्रण|उपहार|परिवहन|हनीमून|अन्य
मुस्लिम|ईसाई|हिंदू|चीनी|जावानी|सुंडानी|मिनांग|बताक`,
  zh: `婚礼筹备
任务、预算和商家都在一处。免费使用，还没有请柬也可以。
新建计划
计划名称
婚礼日期
还没定日期？以后再填也行。
货币
包含的习俗
我们会加入相应的任务，全部都可以修改。
创建计划
还有 {n} 天
就是今天
已过 {n} 天
日期未定
概览
任务清单
预算
商家
成员
设置
已完成 {n}/{t} 项任务
接下来
即将付款
没有待办事项了。
没有未付款项。
宾客
会出席
尚未回复
关联的请柬
宾客的回复会在这里统计。
制作请柬
无
任务
添加任务
编辑任务
完成期限
备注
已逾期
无日期
添加某种习俗的任务
总预算
已预订
已付款
剩余
超出预算
计划金额
按需要分配预算，进度条显示已预订的部分。
设置金额
添加商家
编辑商家
名称
类别
电话或 WhatsApp
考虑中
已预订
价格
比较正在考虑的商家，并记录已预订商家的价格和付款。
还没有商家。
添加付款
编辑付款
用途
金额
付款日期
标记为已付
把链接分享给另一半、家人或婚礼策划。他们可以处理任务、查看商家。谁能看到金额由您决定。
协助者
生成链接
重新生成链接
关闭链接
可查看金额
退出计划
在付款到期前 7、3、1 天给我发邮件
协助{t}
{n} 邀请您协助这个计划。
加入
删除计划
免费婚礼筹备工具：清单、预算和商家
从婚期倒推的任务清单、不超支的预算，以及集中管理的商家和付款。免费，支持 12 种语言。
按婚期安排的清单
即使只剩几个月，每项任务也有自己的日期。可加入穆斯林、基督教、印度教或中式习俗。
没有意外的预算
查看计划、已预订和已付金额。付款到期前 7、3、1 天我们会发邮件提醒。
一起筹备
把一个链接分享给另一半、家人或婚礼策划。谁能看到金额由您决定。
自动统计宾客
关联您的 Wrenletters 请柬，查看有多少人出席。
开始筹备
婚礼筹备清单
婚前{n}
婚礼之后
场地|餐饮|布置|服装|妆发|摄影摄像|音乐与司仪|仪式|戒指|请柬|礼品|交通|蜜月|其他
穆斯林|基督教|印度教|中式|爪哇|巽他|米南加保|巴塔克`,
  ja: `結婚準備プランナー
やること、予算、業者を1か所で管理。無料で、招待状がなくても始められます。
新しいプラン
プラン名
結婚式の日
未定の場合は、あとから設定できます。
通貨
取り入れるしきたり
それぞれに必要なタスクを追加します。すべて変更できます。
プランを作成
あと{n}日
いよいよ今日です
{n}日前
日取り未定
概要
やることリスト
予算
業者
メンバー
設定
{t}件中{n}件完了
次にやること
近づいている支払い
残っているタスクはありません。
未払いはありません。
ゲスト
出席
未回答
連携する招待状
ゲストの返事がここで集計されます。
招待状を作成
なし
タスク
タスクを追加
タスクを編集
期限
メモ
期限切れ
日付なし
しきたりのタスクを追加
予算の合計
予約済み
支払い済み
残り
予算オーバー
予定額
必要なものに予算を割り振ります。バーは予約済みの割合です。
金額を設定
業者を追加
業者を編集
名前
カテゴリー
電話またはWhatsApp
検討中
予約済み
料金
検討中の業者を比べ、予約した業者の料金と支払いを記録します。
業者はまだありません。
支払いを追加
支払いを編集
内容
金額
支払日
支払い済みにする
リンクをパートナー、家族、プランナーに共有できます。タスクの作業と業者の確認ができ、金額を見せる相手はあなたが選びます。
手伝う人
リンクを作成
新しいリンクを作成
リンクを無効にする
金額を見られる
プランから抜ける
支払期限の7日前、3日前、1日前にメールで知らせる
{t}を手伝う
{n}さんがこのプランへの協力を求めています。
参加する
プランを削除
無料の結婚準備プランナー：リスト、予算、業者
式の日から逆算するやることリスト、守れる予算、業者と支払いの一括管理。無料、12言語対応。
日取りに合わせたリスト
残り数か月でも、すべてのタスクに日付が付きます。イスラム教、キリスト教、ヒンドゥー教、中国のしきたりも追加できます。
予想外のない予算
予定、予約済み、支払い済みが一目でわかります。支払期限の7日前、3日前、1日前にメールします。
一緒に準備
1つのリンクをパートナー、家族、プランナーに共有。金額を見せる相手はあなたが選びます。
ゲストも自動で集計
Wrenlettersの招待状を連携すると、出席人数がわかります。
プランを始める
結婚準備チェックリスト
{n}前
結婚式のあと
会場|料理と飲み物|装飾|衣装|ヘアメイク|写真と動画|音楽と司会|儀式|指輪|招待状|贈り物|移動手段|新婚旅行|その他
イスラム教|キリスト教|ヒンドゥー教|中国|ジャワ|スンダ|ミナン|バタック`,
  ko: `웨딩 플래너
할 일, 예산, 업체를 한곳에서 관리하세요. 무료이며 초대장이 없어도 시작할 수 있습니다.
새 계획
계획 이름
결혼식 날짜
날짜가 미정이면 나중에 정해도 됩니다.
통화
포함할 풍습
해당하는 할 일을 추가합니다. 모두 바꿀 수 있습니다.
계획 만들기
{n}일 남음
바로 오늘입니다
{n}일 지남
날짜 미정
개요
할 일 목록
예산
업체
사람
설정
할 일 {t}개 중 {n}개 완료
다음 할 일
다가오는 결제
남은 할 일이 없습니다.
남은 결제가 없습니다.
하객
참석
미응답
연결된 초대장
하객의 답변이 여기에 집계됩니다.
초대장 만들기
없음
할 일
할 일 추가
할 일 수정
마감일
메모
기한 지남
날짜 없음
풍습에 따른 할 일 추가
총예산
예약됨
지불됨
남음
예산 초과
계획
필요에 따라 예산을 나누세요. 막대는 예약된 금액을 보여 줍니다.
금액 정하기
업체 추가
업체 수정
이름
분류
전화 또는 WhatsApp
고려 중
예약됨
가격
고려 중인 업체를 비교하고, 예약한 업체의 가격과 결제를 기록하세요.
아직 업체가 없습니다.
결제 추가
결제 수정
내용
금액
지불일
지불 완료로 표시
링크를 예비 배우자, 가족, 플래너와 공유하세요. 할 일을 처리하고 업체를 볼 수 있습니다. 금액을 볼 사람은 직접 정합니다.
도와주는 사람
링크 만들기
새 링크 만들기
링크 끄기
금액 볼 수 있음
계획에서 나가기
결제 7일, 3일, 1일 전에 이메일로 알림 받기
{t} 돕기
{n}님이 이 계획을 도와 달라고 합니다.
참여하기
계획 삭제
무료 웨딩 플래너: 체크리스트, 예산, 업체
결혼식 날짜에서 거꾸로 세는 체크리스트, 지킬 수 있는 예산, 모든 업체와 결제를 한곳에. 무료, 12개 언어 지원.
날짜에 맞춘 체크리스트
몇 달밖에 남지 않아도 할 일마다 날짜가 정해집니다. 이슬람교, 기독교, 힌두교, 중국 풍습을 추가하세요.
뜻밖의 지출 없는 예산
계획, 예약, 지불 금액을 확인하세요. 결제 7일, 3일, 1일 전에 이메일을 보내 드립니다.
함께 준비하기
링크 하나를 예비 배우자, 가족, 플래너와 공유하세요. 금액을 볼 사람은 직접 정합니다.
하객 수 자동 집계
Wrenletters 초대장을 연결하면 참석 인원을 볼 수 있습니다.
계획 시작하기
결혼 준비 체크리스트
{n} 전
결혼식 후
장소|음식과 음료|장식|의상|메이크업과 헤어|사진과 영상|음악과 사회|예식|반지|초대장|선물|교통|신혼여행|기타
이슬람교|기독교|힌두교|중국|자바|순다|미낭|바탁`,
};

const named = <K extends string>(order: readonly K[], line = ""): Record<K, string> => {
  const words = line.split("|");
  return Object.fromEntries(order.map((key, index) => [key, words[index] ?? key])) as Record<K, string>;
};

export function plannerTexts(locale: Locale): PlannerTexts {
  const lines = LINES[locale].split("\n");
  const [categories, customNames] = lines.slice(KEYS.length);
  return { ...(Object.fromEntries(KEYS.map((key, index) => [key, lines[index] ?? key])) as Record<Key, string>), categories: named(CATEGORY_ORDER, categories), customNames: named(CUSTOM_ORDER, customNames) };
}

/** Puts a number and a name into a text. */
export const fillIn = (text: string, n: string | number, t: string | number = ""): string => text.replace(/\{([nt])\}/g, (_, key) => String(key === "n" ? n : t));
