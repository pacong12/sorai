// Fills the local D1 database with sample accounts and pages through the running dev server.
// Local only: it refuses any base URL that is not localhost.
const BASE = process.env.SEED_BASE_URL ?? "http://localhost:8799";
const SEED_DOMAIN = "sorai.test";

if (new URL(BASE).hostname !== "localhost") throw new Error(`seed-local only runs against localhost, got ${BASE}`);

type Form = Record<string, string>;

function d1(sql: string): void {
  const run = Bun.spawnSync(["bunx", "wrangler", "d1", "execute", "DB", "--local", "--command", sql], { stdout: "pipe", stderr: "pipe" });
  if (run.exitCode !== 0) throw new Error(`d1 failed: ${sql}\n${run.stderr.toString()}`);
}

class Client {
  private cookies = new Map<string, string>();

  async send(path: string, init: { method?: string; form?: Form; json?: unknown } = {}): Promise<Response> {
    const headers = new Headers({ Origin: BASE });
    if (this.cookies.size > 0) headers.set("Cookie", [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "));
    let body: string | null = null;
    if (init.form) {
      headers.set("Content-Type", "application/x-www-form-urlencoded");
      body = new URLSearchParams(init.form).toString();
    } else if (init.json !== undefined) {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(init.json);
    }
    const method = init.method ?? (body === null ? "GET" : "POST");
    const response = await fetch(BASE + path, { method, headers, body, redirect: "manual" });
    for (const cookie of response.headers.getSetCookie()) {
      const [pair = ""] = cookie.split(";");
      const index = pair.indexOf("=");
      if (index > 0) this.cookies.set(pair.slice(0, index), pair.slice(index + 1));
    }
    return response;
  }

  async call(path: string, json: unknown, method = "POST"): Promise<void> {
    const response = await this.send(path, { method, json });
    if (!response.ok) throw new Error(`${method} ${path} -> ${response.status} ${await response.text()}`);
  }

  async post(path: string, form: Form): Promise<void> {
    const response = await this.send(path, { form });
    const location = response.headers.get("location") ?? "";
    if (response.status >= 400 || /msg=(invalid|.*_locked|rate_limited|closed|limit)/.test(location)) {
      throw new Error(`POST ${path} -> ${response.status} ${location}`);
    }
  }
}

type PageSeed = {
  occasion: string;
  slug: string;
  details: Record<string, string | boolean>;
  people: Record<string, string | number>[];
  events: Form[];
  gifts: Form[];
  stories: Form[];
  recipients: string[];
  rsvps: Form[];
  wishes: Form[];
};

const PAGES: PageSeed[] = [
  {
    occasion: "wedding",
    slug: "budi-ani",
    details: {
      title: "The Wedding of Budi & Ani",
      senderName: "",
      message: "",
      openingText: "Dengan memohon rahmat Tuhan Yang Maha Esa, kami bermaksud menyelenggarakan pernikahan putra-putri kami.",
      rsvpDeadline: "2027-05-30",
      askFoodNote: true,
      closingText: "Merupakan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.",
    },
    people: [
      { role: "groom", fullName: "Budi Santoso", nickname: "Budi", parentsText: "Putra Bapak Hadi & Ibu Sri" },
      { role: "bride", fullName: "Ani Lestari", nickname: "Ani", parentsText: "Putri Bapak Joko & Ibu Wati" },
    ],
    events: [
      { title: "Akad Nikah", startsAt: "2027-06-13T08:00", endsAt: "2027-06-13T10:00", timezone: "Asia/Jakarta", venueName: "Masjid Al-Ikhlas", address: "Jl. Melati No. 10, Yogyakarta", mapsUrl: "", dressCode: "" },
      { title: "Resepsi", startsAt: "2027-06-13T19:00", endsAt: "2027-06-13T21:00", timezone: "Asia/Jakarta", venueName: "Gedung Serbaguna Mawar", address: "Jl. Mawar No. 5, Yogyakarta", mapsUrl: "", dressCode: "Batik", note: "Tersedia ruang makan khusus keluarga." },
    ],
    gifts: [
      { kind: "bank", provider: "Bank Contoh", accountNumber: "1234567890", holderName: "Budi Santoso" },
      { kind: "link", provider: "Daftar hadiah", accountNumber: "https://example.com/budi-ani" },
    ],
    stories: [{ title: "Pertama bertemu", happenedOn: "2021-03-14", body: "Kami bertemu di sebuah acara komunitas buku di Yogyakarta." }],
    recipients: ["Pak Joko, 081234567890", "Bu Rina, 081298765432", "Keluarga Wijaya", "Dimas, 085711112222", "Sari"],
    rsvps: [
      { name: "Pak Joko", attendance: "yes", pax: "2", foodNote: "Alergi kacang" },
      { name: "Bu Rina", attendance: "maybe", pax: "1" },
      { name: "Dimas", attendance: "no", pax: "1" },
    ],
    wishes: [
      { name: "Pak Joko", message: "Selamat menempuh hidup baru, semoga sakinah mawaddah warahmah." },
      { name: "Sari", message: "Bahagia selalu, Budi dan Ani!" },
    ],
  },
  {
    occasion: "birthday",
    slug: "ulang-tahun-kirana",
    details: {
      title: "Ulang Tahun Kirana ke-7",
      senderName: "",
      message: "",
      openingText: "Ayo datang dan rayakan hari spesial Kirana bersama kami!",
      closingText: "Sampai jumpa di pesta!",
    },
    people: [{ role: "celebrant", fullName: "Kirana Putri", nickname: "Kirana", parentsText: "Putri Bapak Andi & Ibu Maya", age: 7 }],
    events: [
      { title: "Pesta Ulang Tahun", startsAt: "2027-02-20T15:00", endsAt: "2027-02-20T17:00", timezone: "Asia/Makassar", venueName: "Taman Bermain Ceria", address: "Jl. Pantai Losari No. 3, Makassar", mapsUrl: "", dressCode: "Warna pastel" },
    ],
    gifts: [],
    stories: [],
    recipients: ["Tante Lia, 081311112222", "Om Bayu", "Nadia"],
    rsvps: [{ name: "Tante Lia", attendance: "yes", pax: "3" }],
    wishes: [{ name: "Tante Lia", message: "Selamat ulang tahun, Kirana sayang!" }],
  },
  {
    occasion: "eid_fitr",
    slug: "lebaran-keluarga-santoso",
    details: {
      title: "Selamat Hari Raya Idulfitri",
      senderName: "Keluarga Santoso",
      message: "Mohon maaf lahir dan batin. Semoga kita kembali fitri dan dipertemukan dengan Ramadan berikutnya.",
      openingText: "",
      closingText: "",
    },
    people: [{ role: "sender", fullName: "Keluarga Santoso", nickname: "", parentsText: "" }],
    events: [],
    gifts: [],
    stories: [],
    recipients: ["Pakde Harjo", "Bude Asih", "Mas Teguh, 087788889999"],
    rsvps: [],
    wishes: [{ name: "Bude Asih", message: "Sama-sama, mohon maaf lahir batin juga." }],
  },
];

const ACCOUNTS = [
  { email: `pelanggan@${SEED_DOMAIN}`, name: "Pelanggan Contoh", role: "customer" },
  { email: `admin@${SEED_DOMAIN}`, name: "Super Admin Contoh", role: "super_admin" },
  { email: `support@${SEED_DOMAIN}`, name: "Admin Support Contoh", role: "support_admin" },
] as const;

async function seedPage(client: Client, seed: PageSeed): Promise<void> {
  const created = await client.send("/api/v1/pages", { json: { occasion: seed.occasion, slug: seed.slug } });
  if (created.status !== 201) throw new Error(`create ${seed.slug} -> ${created.status} ${await created.text()}`);
  const { id } = (await created.json()) as { id: number };
  const api = `/api/v1/pages/${id}`;
  for (const section of ["people", "events", "gifts", "stories"] as const) {
    for (const row of seed[section]) await client.call(`${api}/${section}`, row);
  }
  // A new page starts at lock version 0.
  await client.call(`${api}/details`, { lockVersion: 0, allowWishes: true, ...seed.details }, "PUT");
  // The samples count as paid, so they can go out and guests see photos and music added locally.
  d1(`UPDATE pages SET granted_items = json_object(kind, 1, 'photo', 30, 'music', 1, 'theme', 1, 'recipients', 1, 'checkin', 1, 'unbranded', 1) WHERE id = ${Number(id)};`);
  await client.call(`${api}/publish`, {});
  await client.call(`${api}/recipients/import`, { lines: seed.recipients.join("\n") });
  const guest = new Client();
  for (const rsvp of seed.rsvps) await guest.post(`/u/${seed.slug}/rsvp`, rsvp);
  for (const wish of seed.wishes) await guest.post(`/u/${seed.slug}/wishes`, wish);
}

async function main(): Promise<void> {
  const health = await fetch(`${BASE}/health`).catch(() => undefined);
  if (!health?.ok) throw new Error(`dev server not reachable at ${BASE}; start it with: bun run dev`);

  const seedUsers = `SELECT id FROM user WHERE email LIKE '%@${SEED_DOMAIN}'`;
  d1(`DELETE FROM pages WHERE id IN (SELECT page_id FROM page_members WHERE user_id IN (${seedUsers}));`);
  d1(`DELETE FROM user WHERE email LIKE '%@${SEED_DOMAIN}';`);
  d1("DELETE FROM auth_attempts;");

  const password = crypto.randomUUID();
  const clients = new Map<string, Client>();
  for (const account of ACCOUNTS) {
    const client = new Client();
    const registered = await client.send("/api/v1/auth/register", { json: { name: account.name, email: account.email, password } });
    if (registered.status !== 201) throw new Error(`register ${account.email} -> ${registered.status}`);
    clients.set(account.email, client);
    d1(`UPDATE user SET platform_role = '${account.role}', email_verified = 1 WHERE email = '${account.email}';`);
  }

  const customer = clients.get(ACCOUNTS[0].email);
  if (!customer) throw new Error("customer client missing");
  for (const page of PAGES) await seedPage(customer, page);

  console.info(`\nSeed selesai. Buka ${BASE}/app/\n`);
  for (const account of ACCOUNTS) console.info(`  ${account.role.padEnd(14)} ${account.email}`);
  console.info(`\n  Kata sandi (semua akun, berlaku sampai seed berikutnya): ${password}`);
  console.info(`  Halaman publik: ${PAGES.map((page) => `${BASE}/u/${page.slug}`).join("  ")}\n`);
}

await main();
