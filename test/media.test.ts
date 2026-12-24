import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { sniffImage } from "../src/domain/image-sniff";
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

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const WEBP = new TextEncoder().encode("RIFF\u0000\u0000\u0000\u0000WEBPVP8 ");
const GIF = new TextEncoder().encode("GIF89a....");
const HTML = new TextEncoder().encode("<html><script>alert(1)</script>");

const msg = (res: Response) => new URL(res.headers.get("Location") ?? "", "http://x").searchParams.get("msg");
const PLAN = { free: 1, card: 2, basic: 3, premium: 4 } as const;

describe("T-004 image sniffing", () => {
  test("the type comes from the bytes, not the name", () => {
    expect(sniffImage(JPEG)).toBe("image/jpeg");
    expect(sniffImage(PNG)).toBe("image/png");
    expect(sniffImage(WEBP)).toBe("image/webp");
    expect(sniffImage(GIF)).toBeNull();
    expect(sniffImage(HTML)).toBeNull();
    expect(sniffImage(new Uint8Array())).toBeNull();
  });
});

async function pageOnPlan(slug: string, planId: number) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const editor = await h.createPage(cookie, "wedding", slug);
  await h.db.prepare("UPDATE pages SET plan_id = ? WHERE slug = ?").bind(planId, slug).run();
  await h.request(`${editor}/people`, { cookie, json: { role: "groom", fullName: "Budi Santoso" } });
  return { cookie, editor };
}

function upload(cookie: string, editor: string, kind: string, bytes: Uint8Array, extra: Record<string, string> = {}) {
  const body = new FormData();
  body.set("kind", kind);
  for (const [key, value] of Object.entries(extra)) body.set(key, value);
  body.set("file", new File([bytes], "foto.jpg", { type: "image/jpeg" }));
  return h.request(`${editor}/media`, { cookie, multipart: body });
}

async function mediaRows(slug: string) {
  const rows = await h.db
    .prepare("SELECT m.id, m.kind, m.mime, m.storage_key, m.person_id FROM media m JOIN pages p ON p.id = m.page_id WHERE p.slug = ? ORDER BY m.id")
    .bind(slug)
    .all<{ id: number; kind: string; mime: string; storage_key: string; person_id: number | null }>();
  return rows.results;
}

describe("F-22 photo upload", () => {
  test("the free plan has no photos", async () => {
    const { cookie, editor } = await pageOnPlan("foto-gratis", PLAN.free);
    expect(await outcome(upload(cookie, editor, "cover", JPEG))).toBe("photo_limit");
    expect(await mediaRows("foto-gratis")).toEqual([]);
  });

  test("a paid page stores the photo in R2 under a random key with the sniffed type", async () => {
    const { cookie, editor } = await pageOnPlan("foto-sampul", PLAN.premium);
    expect(await outcome(upload(cookie, editor, "cover", PNG))).toBe("ok");
    const [row] = await mediaRows("foto-sampul");
    expect(row?.mime).toBe("image/png");
    const object = await h.media.get(`media/${row?.storage_key}`);
    expect(object?.httpMetadata?.contentType).toBe("image/png");
  });

  test("other types and oversized files are refused", async () => {
    const { cookie, editor } = await pageOnPlan("foto-tolak", PLAN.premium);
    expect(await outcome(upload(cookie, editor, "gallery", GIF))).toBe("photo_type");
    expect(await outcome(upload(cookie, editor, "gallery", HTML))).toBe("photo_type");
    const big = new Uint8Array(5 * 1024 * 1024 + 1);
    big.set(JPEG);
    expect(await outcome(upload(cookie, editor, "gallery", big))).toBe("photo_too_large");
    expect(await mediaRows("foto-tolak")).toEqual([]);
  });

  test("a new cover replaces the old one and deletes its object", async () => {
    const { cookie, editor } = await pageOnPlan("foto-ganti", PLAN.card);
    await upload(cookie, editor, "cover", JPEG);
    const [first] = await mediaRows("foto-ganti");
    expect(await outcome(upload(cookie, editor, "cover", PNG))).toBe("ok");
    const rows = await mediaRows("foto-ganti");
    expect(rows.length).toBe(1);
    expect(rows[0]?.mime).toBe("image/png");
    expect(await h.media.get(`media/${first?.storage_key}`)).toBeNull();
  });

  test("the plan's photo count is enforced", async () => {
    const { cookie, editor } = await pageOnPlan("foto-batas", PLAN.card);
    expect(await outcome(upload(cookie, editor, "cover", JPEG))).toBe("ok");
    expect(await outcome(upload(cookie, editor, "gallery", JPEG))).toBe("photo_limit");
  });

  test("person photos need a person of this page, and go when the person is deleted", async () => {
    const { cookie, editor } = await pageOnPlan("foto-orang", PLAN.premium);
    const other = await pageOnPlan("foto-orang-lain", PLAN.premium);
    const person = await h.db.prepare("SELECT pp.id FROM page_people pp JOIN pages p ON p.id = pp.page_id WHERE p.slug = 'foto-orang'").first<{ id: number }>();
    const foreign = await h.db
      .prepare("SELECT pp.id FROM page_people pp JOIN pages p ON p.id = pp.page_id WHERE p.slug = 'foto-orang-lain'")
      .first<{ id: number }>();
    expect((await upload(cookie, editor, "person", JPEG, { personId: String(foreign?.id) })).status).toBe(404);
    expect(await outcome(upload(cookie, editor, "person", JPEG, { personId: String(person?.id) }))).toBe("ok");
    const [row] = await mediaRows("foto-orang");
    await h.request(`${editor}/people/${person?.id}`, { method: "DELETE", cookie });
    expect(await mediaRows("foto-orang")).toEqual([]);
    expect(await h.media.get(`media/${row?.storage_key}`)).toBeNull();
    expect(other.editor).not.toBe(editor);
  });

  test("non-members cannot upload or delete", async () => {
    const owner = await pageOnPlan("foto-milik", PLAN.premium);
    await upload(owner.cookie, owner.editor, "cover", JPEG);
    const [row] = await mediaRows("foto-milik");
    const stranger = await h.signUp("foto-asing@example.com");
    expect((await upload(stranger, owner.editor, "gallery", JPEG)).status).toBe(404);
    expect((await h.request(`${owner.editor}/media/${row?.id}`, { method: "DELETE", cookie: stranger })).status).toBe(404);
    expect((await mediaRows("foto-milik")).length).toBe(1);
  });
});

describe("F-22 photo serving", () => {
  test("a draft page's photo is for members only and never cached", async () => {
    const { cookie, editor } = await pageOnPlan("foto-draf", PLAN.premium);
    await upload(cookie, editor, "cover", JPEG);
    const [row] = await mediaRows("foto-draf");
    const path = `/media/${row?.storage_key}`;
    expect((await h.request(path)).status).toBe(404);
    const own = await h.request(path, { cookie });
    expect(own.status).toBe(200);
    expect(own.headers.get("Content-Type")).toBe("image/jpeg");
    expect(own.headers.get("Cache-Control")).toBe("private, no-store");
    expect(own.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(own.headers.get("Content-Security-Policy")).toContain("sandbox");
  });

  test("a published page's photo is public, cacheable and shown on the page", async () => {
    const { cookie, editor } = await pageOnPlan("foto-terbit", PLAN.premium);
    await h.request(`${editor}/events`, {
      cookie,
      json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" },
    });
    await upload(cookie, editor, "gallery", WEBP);
    await h.request(`${editor}/publish`, { cookie, json: {} });
    const [row] = await mediaRows("foto-terbit");
    const res = await h.request(`/media/${row?.storage_key}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toContain("public");
    expect(await (await h.request("/u/foto-terbit")).text()).toContain(`/media/${row?.storage_key}`);
  });

  test("unknown or malformed keys are 404", async () => {
    expect((await h.request(`/media/${crypto.randomUUID()}`)).status).toBe(404);
    expect((await h.request("/media/../../etc")).status).toBe(404);
  });
});

describe("F-23 music library", () => {
  async function addTrack(active = true) {
    const key = crypto.randomUUID();
    await h.media.put(`music/${key}`, new Uint8Array([0x49, 0x44, 0x33]));
    const row = await h.db
      .prepare("INSERT INTO music_tracks (title, artist, license, storage_key, bytes, is_active, created_at) VALUES ('Lagu', 'Pemusik', 'CC BY 4.0', ?, 3, ?, '2027-01-01') RETURNING id")
      .bind(key, active ? 1 : 0)
      .first<{ id: number }>();
    return { id: row?.id ?? 0, key };
  }

  test("paid pages pick a library track; the public page plays it without autoplay", async () => {
    const track = await addTrack();
    const { cookie, editor } = await pageOnPlan("musik-ok", PLAN.basic);
    expect(await outcome(h.request(`${editor}/music`, { method: "PUT", cookie, json: { trackId: track.id } }))).toBe("ok");
    await h.request(`${editor}/events`, {
      cookie,
      json: { title: "Resepsi", startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: "Gedung", address: "Jl. Mawar 1" },
    });
    await h.request(`${editor}/publish`, { cookie, json: {} });
    const html = await (await h.request("/u/musik-ok")).text();
    expect(html).toContain(`/music/${track.key}`);
    expect(html).not.toContain("autoplay");
    const audio = await h.request(`/music/${track.key}`);
    expect(audio.headers.get("Content-Type")).toBe("audio/mpeg");
  });

  test("the free plan has no music, and inactive tracks cannot be picked or played", async () => {
    const track = await addTrack();
    const free = await pageOnPlan("musik-gratis", PLAN.free);
    expect(await outcome(h.request(`${free.editor}/music`, { method: "PUT", cookie: free.cookie, json: { trackId: track.id } }))).toBe("music_not_in_plan");
    const inactive = await addTrack(false);
    const paid = await pageOnPlan("musik-nonaktif", PLAN.basic);
    expect((await h.request(`${paid.editor}/music`, { method: "PUT", cookie: paid.cookie, json: { trackId: inactive.id } })).status).toBe(404);
    expect((await h.request(`/music/${inactive.key}`)).status).toBe(404);
  });
});
