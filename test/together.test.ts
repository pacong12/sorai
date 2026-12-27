import { lockAnswer } from "../src/domain/card-lock";
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { unzipSync } from "fflate";
import { createDb } from "../src/db/client";
import { isGoodSchedule, opensInstant, waitsUntil } from "../src/domain/schedule";
import { sniffVoice } from "../src/domain/voice";
import { byteRange } from "../src/lib/byte-range";
import { crc32, zipStream } from "../src/lib/zip";
import { runDailyJobs } from "../src/modules/pages/archive.job";
import { createHarness, outcome, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const NOW = "2027-01-10T03:00:00.000Z";
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const MP4 = new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20, 1, 2, 3, 4]);
const HTML = new TextEncoder().encode("<html><script>alert(1)</script>");
const msg = (res: Response) => new URL(res.headers.get("Location") ?? "", "http://x").searchParams.get("msg");

async function cardPage(slug: string, { publish = true } = {}) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "birthday_card", slug);
  const { page } = await (await h.request(editor, { cookie })).json<{ page: { lockVersion: number } }>();
  expect(await outcome(h.request(`${editor}/details`, { cookie, method: "PUT", json: { lockVersion: page.lockVersion, title: "Selamat Ulang Tahun Rani", senderName: "Dewi", message: "Pesan rahasia untuk Rani", openingText: "", closingText: "" } }))).toBe("ok");
  if (publish) expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
  return { cookie, editor };
}

async function weddingPage(slug: string, extras: string[] = ["album"]) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug);
  await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi Santoso" } });
  await h.request(`${editor}/events`, { cookie, json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" } });
  await h.request(`${editor}/extras`, { cookie, method: "PUT", json: { extras } });
  expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
  return { cookie, editor };
}

function withFile(field: string, bytes: Uint8Array, values: Record<string, string> = {}) {
  const body = new FormData();
  for (const [name, value] of Object.entries(values)) body.set(name, value);
  body.set(field, new File([bytes], "berkas"));
  return body;
}

const voiceKeys = async (slug: string) =>
  (await h.db.prepare("SELECT v.storage_key AS key, v.wish_id AS wishId FROM voices v JOIN pages p ON p.id = v.page_id WHERE p.slug = ? ORDER BY v.id").bind(slug).all<{ key: string; wishId: number | null }>()).results;
const photoRows = async (slug: string) =>
  (await h.db.prepare("SELECT g.id, g.storage_key AS key, g.is_shown AS isShown FROM guest_photos g JOIN pages p ON p.id = g.page_id WHERE p.slug = ? ORDER BY g.id").bind(slug).all<{ id: number; key: string; isShown: number }>()).results;

describe("T-092 a card that opens later", () => {
  test("the moment is read on the recipient's clock, lies ahead and within a year", () => {
    const midnight = { opensAt: "2027-01-11T00:00", opensZone: "Asia/Tokyo" };
    expect(opensInstant(midnight)).toBe("2027-01-10T15:00:00.000Z");
    expect(waitsUntil(midnight, NOW)).toBe("2027-01-10T15:00:00.000Z");
    expect(waitsUntil(midnight, "2027-01-10T15:00:00.000Z")).toBeNull();
    expect(waitsUntil({ opensAt: null, opensZone: null }, NOW)).toBeNull();
    expect(isGoodSchedule(midnight, NOW)).toBe(true);
    expect(isGoodSchedule({ ...midnight, opensAt: "2027-01-10T00:00" }, NOW)).toBe(false);
    expect(isGoodSchedule({ ...midnight, opensAt: "2028-06-01T00:00" }, NOW)).toBe(false);
    expect(isGoodSchedule({ ...midnight, opensZone: "Mars/Olympus" }, NOW)).toBe(false);
  });

  test("until then nothing of the card leaves the server; after it the card opens", async () => {
    const { cookie, editor } = await cardPage("kartu-nanti");
    expect(await outcome(h.request(`${editor}/voice`, { cookie, multipart: withFile("file", MP4) }))).toBe("ok");
    await h.request(`${editor}/recipients`, { cookie, json: { name: "Rani" } });
    const { code } = (await h.db.prepare("SELECT code FROM recipients r JOIN pages p ON p.id = r.page_id WHERE p.slug = 'kartu-nanti'").first<{ code: string }>()) ?? { code: "" };
    expect(await outcome(h.request(`${editor}/opening`, { cookie, method: "PUT", json: { opensAt: "2027-01-11T00:00", timezone: "Asia/Jakarta" } }))).toBe("ok");

    const link = (await h.request(`/u/kartu-nanti?to=${code}`)).headers.get("Location") ?? "";
    const waiting = await (await h.request(link)).text();
    expect(waiting).toContain('data-countdown="2027-01-10T17:00:00.000Z"');
    expect(waiting).toContain("Rani");
    expect(waiting).not.toContain("Pesan rahasia");
    expect(waiting).not.toContain("Selamat Ulang Tahun");
    expect(waiting).not.toContain("/voice/");
    const opened = () => h.db.prepare("SELECT opened_at AS at FROM recipients WHERE code = ?").bind(code).first<{ at: string | null }>();
    expect((await opened())?.at).toBeNull();
    const [voice] = await voiceKeys("kartu-nanti");
    expect((await h.request(`/voice/${voice?.key}`)).status).toBe(404);
    expect((await h.request(`/voice/${voice?.key}`, { cookie })).status).toBe(200);
    // The owner still sees the card itself.
    expect(await (await h.request(`${editor.replace("/api/v1/pages", "/dashboard/p")}/preview`, { cookie })).text()).toContain("Pesan rahasia");

    h.setNow("2027-01-10T17:00:00.000Z");
    try {
      expect(await (await h.request(link)).text()).toContain("Pesan rahasia");
      expect((await opened())?.at).not.toBeNull();
      expect((await h.request(`/voice/${voice?.key}`)).status).toBe(200);
    } finally {
      h.setNow(NOW);
    }
  });

  test("a card is archived 90 days after it opens, not after it was published", async () => {
    const { cookie, editor } = await cardPage("kartu-umur");
    const expiry = async () => (await h.db.prepare("SELECT expires_at AS at FROM pages WHERE slug = 'kartu-umur'").first<{ at: string }>())?.at;
    expect(await expiry()).toBe("2027-04-10T03:00:00.000Z");
    const put = (opensAt: string | null) => outcome(h.request(`${editor}/opening`, { cookie, method: "PUT", json: { opensAt, timezone: "UTC" } }));
    expect(await put("2027-06-01T00:00")).toBe("ok");
    expect(await expiry()).toBe("2027-08-30T00:00:00.000Z");
    expect(await put(null)).toBe("ok");
    expect(await expiry()).toBe("2027-04-10T03:00:00.000Z");
    expect(await put("2027-01-01T00:00")).toBe("opening_time");
  });

  test("an invitation cannot be scheduled, signed or spoken", async () => {
    const { cookie, editor } = await weddingPage("undangan-biasa", []);
    expect((await h.request(`${editor}/opening`, { cookie, method: "PUT", json: { opensAt: null, timezone: "UTC" } })).status).toBe(404);
    expect((await h.request(`${editor}/signing`, { cookie, method: "PUT", json: { on: true } })).status).toBe(404);
    expect((await h.request(`${editor}/voice`, { cookie, multipart: withFile("file", MP4) })).status).toBe(404);
  });
});

describe("T-111 a card behind a question", () => {
  const unlock = (slug: string, answer: string, headers: Record<string, string> = {}) => h.request(`/u/${slug}/unlock`, { form: { answer }, headers });
  const lock = (editor: string, cookie: string, question: string, answer: string) => outcome(h.request(`${editor}/lock`, { cookie, method: "PUT", json: { question, answer } }));

  test("capitals, spaces and punctuation do not matter, and an answer needs two characters", () => {
    expect(["12/05/2020", "12-05-2020", " 12 05 2020 "].map(lockAnswer)).toEqual(["12052020", "12052020", "12052020"]);
    expect(lockAnswer("Pasta Bar!")).toBe("pastabar");
    expect(lockAnswer("東京")).toBe("東京");
    expect(["", "a", "?!", "🎂"].map(lockAnswer)).toEqual([null, null, null, null]);
  });

  test("nothing of the card shows before the right answer, and a new answer locks it again", async () => {
    const { cookie, editor } = await cardPage("kartu-kunci");
    expect(await lock(editor, cookie, "Kota <pertama>?", "?")).toBe("lock_answer");
    expect(await lock(editor, cookie, "Kota <pertama>?", "")).toBe("lock_answer");
    expect(await lock(editor, cookie, "Kota <pertama>?", "Bandung")).toBe("ok");
    const { page } = await (await h.request(editor, { cookie })).json<{ page: Record<string, unknown> }>();
    expect(page).toMatchObject({ isLocked: true, lockQuestion: "Kota <pertama>?" });
    expect(JSON.stringify(page)).not.toMatch(/bandung|lockHash/i);
    await h.request(`${editor}/recipients`, { cookie, json: { name: "Rani" } });

    const { code } = (await h.db.prepare("SELECT code FROM recipients r JOIN pages p ON p.id = r.page_id WHERE p.slug = 'kartu-kunci'").first<{ code: string }>()) ?? { code: "" };
    const link = (await h.request(`/u/kartu-kunci?to=${code}`)).headers.get("Location") ?? "";
    const opened = async () => (await h.db.prepare("SELECT opened_at AS at FROM recipients WHERE code = ?").bind(code).first<{ at: string | null }>())?.at;
    const closed = await (await h.request(link)).text();
    expect(closed).toContain("Kota &lt;pertama&gt;?");
    expect(closed).toContain("Rani");
    expect(closed).not.toContain("Pesan rahasia");
    expect(closed).not.toContain("Selamat Ulang Tahun");
    expect(await opened()).toBeNull();
    // A reply is part of the card too.
    expect((await h.request("/u/kartu-kunci/wishes", { form: { name: "X", message: "Y" } })).status).toBe(404);

    const wrong = await unlock("kartu-kunci", "Jakarta");
    expect(wrong.headers.get("Location")).toContain("msg=lock_wrong");
    expect(wrong.headers.get("Set-Cookie")).toBeNull();
    const right = await h.request("/u/kartu-kunci/unlock", { form: { answer: " BANDUNG ", to: code } });
    expect(right.headers.get("Location")).toBe(link);
    const set = right.headers.get("Set-Cookie") ?? "";
    expect(set).toContain("HttpOnly");
    expect(set).toContain("Path=/u/kartu-kunci");
    const pass = set.split(";")[0] ?? "";
    expect(await (await h.request(link, { cookie: pass })).text()).toContain("Pesan rahasia");
    expect(await opened()).not.toBeNull();
    expect(await (await h.request(link, { cookie: `${pass.slice(0, -1)}0x` })).text()).not.toContain("Pesan rahasia");

    // Only the question changes: whoever opened it keeps the card.
    expect(await lock(editor, cookie, "Kota mana?", "")).toBe("ok");
    expect(await (await h.request(link, { cookie: pass })).text()).toContain("Pesan rahasia");
    expect(await lock(editor, cookie, "", "4821")).toBe("ok");
    expect(await (await h.request(link, { cookie: pass })).text()).not.toContain("Pesan rahasia");
    expect(await outcome(h.request(`${editor}/lock`, { cookie, method: "DELETE" }))).toBe("ok");
    expect(await (await h.request(link)).text()).toContain("Pesan rahasia");
    expect((await unlock("kartu-kunci", "4821")).status).toBe(404);
  });

  test("guessing stops after ten tries, for the right answer as well", async () => {
    const { cookie, editor } = await cardPage("kartu-tebak");
    expect(await lock(editor, cookie, "", "4821")).toBe("ok");
    const visitor = { "cf-connecting-ip": "203.0.113.9" };
    for (let guess = 0; guess < 10; guess += 1) expect((await unlock("kartu-tebak", `10${guess}0`, visitor)).headers.get("Location")).toContain("lock_wrong");
    expect((await unlock("kartu-tebak", "4821", visitor)).headers.get("Location")).toContain("lock_wait");
    expect((await unlock("kartu-tebak", "4821", { "cf-connecting-ip": "203.0.113.10" })).headers.get("Set-Cookie")).toContain("card_");
  });

  test("an invitation has no lock, and strangers cannot set one", async () => {
    const { cookie, editor } = await weddingPage("undangan-tanpa-kunci", []);
    expect((await h.request(`${editor}/lock`, { cookie, method: "PUT", json: { question: "", answer: "4821" } })).status).toBe(404);
    const card = await cardPage("kartu-orang");
    expect((await h.request(`${card.editor}/lock`, { cookie, method: "PUT", json: { question: "", answer: "4821" } })).status).toBe(404);
  });
});

describe("T-093 voice messages", () => {
  test("the type comes from the bytes", () => {
    expect(sniffVoice(MP4)).toBe("audio/mp4");
    expect(sniffVoice(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]))).toBe("audio/webm");
    expect(sniffVoice(new TextEncoder().encode("OggS...."))).toBe("audio/ogg");
    expect(sniffVoice(HTML)).toBeNull();
  });

  test("the sender keeps one recording, and only a real one", async () => {
    const { cookie, editor } = await cardPage("suara-kartu");
    const send = (bytes: Uint8Array) => outcome(h.request(`${editor}/voice`, { cookie, multipart: withFile("file", bytes) }));
    expect(await send(HTML)).toBe("voice_type");
    expect(await send(MP4)).toBe("ok");
    const [first] = await voiceKeys("suara-kartu");
    expect(await (await h.request("/u/suara-kartu")).text()).toContain(`/voice/${first?.key}`);
    expect(await send(MP4)).toBe("ok");
    const now = await voiceKeys("suara-kartu");
    expect(now).toHaveLength(1);
    expect(now[0]?.key).not.toBe(first?.key);
    expect(await h.media.get(`voice/${first?.key}`)).toBeNull();
    expect(await outcome(h.request(`${editor}/voice`, { cookie, method: "DELETE" }))).toBe("ok");
    expect(await voiceKeys("suara-kartu")).toEqual([]);
    expect(await h.media.get(`voice/${now[0]?.key}`)).toBeNull();
  });

  test("a guest's voice goes with their wish, and disappears when the wish is hidden", async () => {
    const { cookie, editor } = await weddingPage("suara-tamu", []);
    const ip = "10.93.0.1";
    expect(msg(await h.request("/u/suara-tamu/wishes", { ip, multipart: withFile("voice", MP4, { name: "Sari", message: "" }) }))).toBe("ok_wish");
    // Neither words nor a voice; and an empty file field is no voice.
    expect(msg(await h.request("/u/suara-tamu/wishes", { ip, multipart: withFile("voice", new Uint8Array(), { name: "Sari", message: "" }) }))).toBe("invalid_input");
    expect(msg(await h.request("/u/suara-tamu/wishes", { ip, multipart: withFile("voice", HTML, { name: "Sari", message: "Halo" }) }))).toBe("voice_type");
    const [voice, ...others] = await voiceKeys("suara-tamu");
    expect(others).toEqual([]);
    expect(await (await h.request("/u/suara-tamu")).text()).toContain(`/voice/${voice?.key}`);
    expect((await h.request(`/voice/${voice?.key}`)).status).toBe(200);
    await h.request(`${editor}/wishes/${voice?.wishId}`, { cookie, method: "PUT", json: { isHidden: true } });
    expect((await h.request(`/voice/${voice?.key}`)).status).toBe(404);
    expect((await h.request(`/voice/${voice?.key}`, { cookie })).status).toBe(200);
  });

  test("a spoken reply to a card is for its sender alone", async () => {
    const { cookie, editor } = await cardPage("suara-balasan");
    await h.request(`${editor}/parts`, { cookie, method: "PUT", json: { hidden: [], allowWishes: true } });
    expect(msg(await h.request("/u/suara-balasan/wishes", { ip: "10.93.0.2", multipart: withFile("voice", MP4, { name: "Rani" }) }))).toBe("ok_wish");
    const [voice] = await voiceKeys("suara-balasan");
    expect((await h.request(`/voice/${voice?.key}`)).status).toBe(404);
    expect((await h.request(`/voice/${voice?.key}`, { cookie })).status).toBe(200);
  });

  test("a player may ask for a piece of the file, as Safari does", async () => {
    expect(byteRange("bytes=0-1", 16)).toEqual({ from: 0, to: 1 });
    expect(byteRange("bytes=10-", 16)).toEqual({ from: 10, to: 15 });
    expect(byteRange("bytes=-4", 16)).toEqual({ from: 12, to: 15 });
    expect(byteRange("bytes=20-", 16)).toBe("unsatisfiable");
    expect(byteRange("lines=1-2", 16)).toBeNull();
    const { cookie, editor } = await cardPage("suara-potong");
    await h.request(`${editor}/voice`, { cookie, multipart: withFile("file", MP4) });
    const [voice] = await voiceKeys("suara-potong");
    const piece = await h.request(`/voice/${voice?.key}`, { headers: { Range: "bytes=4-7" } });
    expect(piece.status).toBe(206);
    expect(piece.headers.get("Content-Range")).toBe(`bytes 4-7/${MP4.length}`);
    expect(await piece.text()).toBe("ftyp");
    expect((await h.request(`/voice/${voice?.key}`, { headers: { Range: "bytes=99-" } })).status).toBe(416);
  });
});

describe("T-094 a card signed by many", () => {
  test("whoever has the link writes on it, also before it is published; the owner can hide a note and close the link", async () => {
    const { cookie, editor } = await cardPage("kartu-bersama", { publish: false });
    const signUrl = async () => (await (await h.request(editor, { cookie })).json<{ page: { signUrl: string | null } }>()).page.signUrl;
    expect(await signUrl()).toBeNull();
    const signing = (on: boolean) => outcome(h.request(`${editor}/signing`, { cookie, method: "PUT", json: { on } }));
    expect(await signing(true)).toBe("ok");
    const path = new URL((await signUrl()) ?? "").pathname;
    expect((await h.request(path)).status).toBe(200);
    expect(msg(await h.request(path, { ip: "10.94.0.1", form: { name: "Tono", message: "Panjang umur" } }))).toBe("ok_note");
    expect(msg(await h.request(path, { ip: "10.94.0.1", multipart: withFile("voice", MP4, { name: "Tini", message: "Sehat selalu" }) }))).toBe("ok_note");
    // Those who sign do not read each other.
    expect(await (await h.request(path)).text()).not.toContain("Panjang umur");

    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
    const card = await (await h.request("/u/kartu-bersama")).text();
    expect(card.indexOf("Panjang umur")).toBeGreaterThan(-1);
    expect(card.indexOf("Sehat selalu")).toBeGreaterThan(card.indexOf("Panjang umur"));
    const [voice] = await voiceKeys("kartu-bersama");
    expect((await h.request(`/voice/${voice?.key}`)).status).toBe(200);

    const { notes, wishes } = await (await h.request(`${editor}/responses`, { cookie })).json<{ notes: { id: number; name: string }[]; wishes: unknown[] }>();
    expect(notes.map(({ name }) => name)).toEqual(["Tono", "Tini"]);
    expect(wishes).toEqual([]);
    await h.request(`${editor}/wishes/${notes[0]?.id}`, { cookie, method: "PUT", json: { isHidden: true } });
    expect(await (await h.request("/u/kartu-bersama")).text()).not.toContain("Panjang umur");

    expect(await signing(false)).toBe("ok");
    expect((await h.request(path)).status).toBe(404);
    expect((await h.request(path, { form: { name: "Tono", message: "Lagi" } })).status).toBe(404);
  });

  test("one address can sign for a whole office, not without end", async () => {
    const { cookie, editor } = await cardPage("kartu-kantor");
    await h.request(`${editor}/signing`, { cookie, method: "PUT", json: { on: true } });
    const token = (await h.db.prepare("SELECT sign_token AS token FROM pages WHERE slug = 'kartu-kantor'").first<{ token: string }>())?.token;
    const sign = () => h.request(`/sign/${token}`, { ip: "10.94.0.9", form: { name: "Rekan", message: "Selamat" } }).then(msg);
    for (let i = 0; i < 30; i += 1) expect(await sign()).toBe("ok_note");
    expect(await sign()).toBe("rate_limited");
  });
});

describe("T-095 photos from guests", () => {
  const send = (slug: string, bytes: Uint8Array = JPEG, ip = "10.95.0.1") => h.request(`/photos/${slug}`, { ip, multipart: withFile("file", bytes, { name: "Tamu" }) });

  test("the album exists only when it is switched on, paid and published", async () => {
    await weddingPage("album-mati", []);
    expect((await h.request("/photos/album-mati")).status).toBe(404);
    expect((await send("album-mati")).status).toBe(404);
    expect(await (await h.request("/u/album-mati")).text()).not.toContain("/photos/album-mati");
    await weddingPage("album-tagihan");
    await h.db.prepare("UPDATE pages SET granted_items = '{}' WHERE slug = 'album-tagihan'").run();
    expect((await h.request("/photos/album-tagihan")).status).toBe(404);
  });

  test("a photo is the owner's alone until it is approved", async () => {
    const { cookie, editor } = await weddingPage("album-tamu");
    expect(await (await h.request("/u/album-tamu")).text()).toContain("/photos/album-tamu");
    expect(await outcome(send("album-tamu", HTML))).toBe("photo_type");
    expect(await outcome(send("album-tamu"))).toBe("ok");
    expect(await outcome(send("album-tamu"))).toBe("ok");
    const [first, second] = await photoRows("album-tamu");
    const seen = async () => (await h.request("/photos/album-tamu")).text();
    expect(await seen()).not.toContain("/album/");
    expect((await h.request(`/album/${first?.key}`)).status).toBe(404);
    expect((await h.request(`/album/${first?.key}`, { cookie })).status).toBe(200);
    expect(await outcome(h.request(`${editor}/album/${first?.id}`, { cookie, method: "PUT", json: { isShown: true } }))).toBe("ok");
    expect(await seen()).toContain(`/album/${first?.key}`);
    expect(await seen()).not.toContain(`/album/${second?.key}`);
    // "Show all" covers what was on the owner's screen, not a photo that arrived since.
    await send("album-tamu");
    expect(await outcome(h.request(`${editor}/album/shown`, { cookie, method: "PUT", json: { upTo: second?.id } }))).toBe("ok");
    expect((await photoRows("album-tamu")).map(({ isShown }) => isShown)).toEqual([1, 1, 0]);
    expect(await outcome(h.request(`${editor}/album/${first?.id}`, { cookie, method: "DELETE" }))).toBe("ok");
    expect(await h.media.get(`album/${first?.key}`)).toBeNull();

    const other = await h.signUp("album-orang-lain@example.com");
    expect((await h.request(`${editor}/album`, { cookie: other })).status).toBe(404);
    expect((await h.request(`/album/${(await photoRows("album-tamu"))[1]?.key}`, { cookie: other })).status).toBe(404);
  });

  test("the owner downloads everything in one file", async () => {
    const { cookie, editor } = await weddingPage("album-unduh");
    await send("album-unduh");
    await send("album-unduh");
    const res = await h.request(`${editor}/album/download`, { cookie });
    const files = unzipSync(new Uint8Array(await res.arrayBuffer()));
    expect(Object.keys(files)).toEqual(["album-unduh-1.jpg", "album-unduh-2.jpg"]);
    expect(files["album-unduh-1.jpg"]).toEqual(JPEG);
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
    const withGap = zipStream([{ name: "a", read: async () => null }, { name: "é.jpg", read: async () => JPEG }]);
    expect(Object.keys(unzipSync(new Uint8Array(await new Response(withGap).arrayBuffer())))).toEqual(["é.jpg"]);
  });

  test("deleting guest data deletes the files of guests, not the sender's own", async () => {
    const { cookie, editor } = await weddingPage("album-hapus");
    await send("album-hapus");
    await h.request("/u/album-hapus/wishes", { ip: "10.95.0.3", multipart: withFile("voice", MP4, { name: "Sari" }) });
    const [photo] = await photoRows("album-hapus");
    const [voice] = await voiceKeys("album-hapus");
    expect(await outcome(h.request(`${editor}/guest-data/delete`, { cookie, json: { confirm: true } }))).toBe("ok");
    expect(await photoRows("album-hapus")).toEqual([]);
    expect(await voiceKeys("album-hapus")).toEqual([]);
    expect(await h.media.get(`album/${photo?.key}`)).toBeNull();
    expect(await h.media.get(`voice/${voice?.key}`)).toBeNull();

    const card = await cardPage("kartu-hapus");
    await h.request(`${card.editor}/voice`, { cookie: card.cookie, multipart: withFile("file", MP4) });
    await h.db.prepare("UPDATE pages SET status = 'archived', archived_at = '2027-01-01T00:00:00.000Z' WHERE slug = 'kartu-hapus'").run();
    await runDailyJobs(createDb(h.db), "2027-05-01T00:00:00.000Z", h.media);
    expect(await voiceKeys("kartu-hapus")).toHaveLength(1);
  });
});
