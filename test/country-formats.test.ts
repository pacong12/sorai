import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { rsvpDeadlinePassed } from "../src/domain/page-rules";
import { createHarness, outcome, previewOf, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

const T0 = "2027-01-10T03:00:00.000Z";
const msg = (res: Response) => new URL(res.headers.get("Location") ?? "", "http://x").searchParams.get("msg");
const event = (title: string, extra: Record<string, unknown> = {}) => ({ title, startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta", venueName: `Gedung ${title}`, address: "Jl. Mawar 1", ...extra });
const details = { lockVersion: 0, title: "Budi & Ani", senderName: "", openingText: "", closingText: "", allowWishes: true, locale: "id" };

type Editor = { cookie: string; editor: string };
type Listed = { id: number; name: string; eventIds: number[]; link: string };

/** Published, with an open reception and an akad for selected guests. */
async function wedding(slug: string, extra: Record<string, unknown> = {}) {
  const cookie = await h.signUp(`${slug}@example.com`);
  const page: Editor = { cookie, editor: await h.createPage(cookie, "wedding", slug) };
  await send(page, "/people", { role: "groom", fullName: "Budi Santoso" });
  await send(page, "/events", event("Resepsi", { note: "Tamu pria dan wanita terpisah" }));
  await send(page, "/events", event("Akad", { startsAt: "2027-02-13T08:00", isPrivate: true }));
  expect(await send(page, "/details", { ...details, ...extra }, "PUT")).toBe("ok");
  expect(await send(page, "/publish", {})).toBe("ok");
  const { content } = await (await h.request(page.editor, { cookie })).json<{ content: { events: { id: number; title: string }[] } }>();
  const idOf = (title: string) => content.events.find((row) => row.title === title)?.id ?? 0;
  return { ...page, akad: idOf("Akad"), reception: idOf("Resepsi") };
}

const send = ({ cookie, editor }: Editor, path: string, json: unknown, method = "POST") => outcome(h.request(`${editor}${path}`, { method, cookie, json }));
const html = async (path: string) => (await h.request(path)).text();

async function guests({ cookie, editor }: Editor): Promise<Listed[]> {
  return (await (await h.request(`${editor}/recipients`, { cookie })).json<{ recipients: Listed[] }>()).recipients;
}

async function guest(page: Editor, name: string) {
  const found = (await guests(page)).find((row) => row.name === name);
  if (!found) throw new Error(`no guest ${name}`);
  const path = new URL(found.link).pathname;
  return { ...found, path, code: path.slice(-8).toUpperCase() };
}

describe("T-025 RSVP deadline", () => {
  test("the whole deadline day counts, in the zone of the first event", () => {
    const events = [
      { startsAt: "2027-02-14T10:00", timezone: "Europe/London" },
      { startsAt: "2027-02-13T19:00", timezone: "Asia/Jakarta" },
    ];
    expect(rsvpDeadlinePassed("2027-01-10", events, "2027-01-10T16:59:59.000Z")).toBe(false);
    expect(rsvpDeadlinePassed("2027-01-10", events, "2027-01-10T17:00:00.000Z")).toBe(true);
    expect(rsvpDeadlinePassed(null, events, "2099-01-01T00:00:00.000Z")).toBe(false);
  });

  test("guests see the date, and answers after it are refused", async () => {
    await wedding("tenggat", { rsvpDeadline: "2027-01-10" });
    expect(await html("/u/tenggat")).toContain("Mohon konfirmasi paling lambat Minggu, 10 Januari 2027.");
    const answer = () => h.request("/u/tenggat/rsvp", { form: { name: "Rina", attendance: "yes", pax: "1" } });
    expect(msg(await answer())).toBe("ok_rsvp");
    h.setNow("2027-01-10T17:00:00.000Z");
    try {
      expect(msg(await answer())).toBe("rsvp_closed");
      const page = await html("/u/tenggat");
      expect(page).toContain("Konfirmasi kehadiran sudah ditutup pada Minggu, 10 Januari 2027.");
      expect(page).not.toContain('action="/u/tenggat/rsvp"');
      expect(page).toContain('action="/u/tenggat/wishes"');
    } finally {
      h.setNow(T0);
    }
    expect(await h.db.prepare("SELECT COUNT(*) AS n FROM rsvps r JOIN pages p ON p.id = r.page_id WHERE p.slug = 'tenggat'").first("n")).toBe(1);
  });

  test("an empty date clears the deadline and an impossible one is refused", async () => {
    const page = await wedding("tenggat-salah", { rsvpDeadline: "" });
    expect(await html("/u/tenggat-salah")).not.toContain("paling lambat");
    expect(await send(page, "/details", { ...details, lockVersion: 1, rsvpDeadline: "2027-02-30" }, "PUT")).toBe("invalid_input");
  });
});

describe("T-025 food notes", () => {
  test("asked, saved, shown to members and exported, never on the public page", async () => {
    const page = await wedding("makanan", { askFoodNote: true });
    await send(page, "/recipients", { name: "Rina" });
    const { code, path } = await guest(page, "Rina");
    expect(await html(path)).toContain('name="foodNote"');
    await h.request("/u/makanan/rsvp", { form: { to: code, attendance: "yes", pax: "1", foodNote: "=alergi kacang" } });
    expect(await (await h.request(`${page.editor}/responses`, { cookie: page.cookie })).json()).toMatchObject({ rsvps: [{ name: "Rina", foodNote: "=alergi kacang" }] });
    expect(await (await h.request(`${page.editor}/recipients.csv`, { cookie: page.cookie })).text()).toContain("'=alergi kacang");
    for (const open of ["/u/makanan", path]) expect(await html(open)).not.toContain("=alergi kacang");
    await h.request("/u/makanan/rsvp", { form: { to: code, attendance: "no", pax: "1", foodNote: "alergi kacang" } });
    expect(await (await h.request(`${page.editor}/responses`, { cookie: page.cookie })).json()).toMatchObject({ rsvps: [{ foodNote: null }] });
  });

  test("a page that does not ask stores nothing", async () => {
    const page = await wedding("tanpa-makanan");
    expect(await html("/u/tanpa-makanan")).not.toContain('name="foodNote"');
    await h.request("/u/tanpa-makanan/rsvp", { form: { name: "Rina", attendance: "yes", pax: "1", foodNote: "vegetarian" } });
    expect(await (await h.request(`${page.editor}/responses`, { cookie: page.cookie })).json()).toMatchObject({ rsvps: [{ foodNote: null }] });
  });
});

describe("T-025 gift links", () => {
  test("a registry opens in a new tab; only https is accepted", async () => {
    const page = await wedding("hadiah");
    const link = (accountNumber: string) => send(page, "/gifts", { kind: "link", provider: "Toko Kado", accountNumber });
    expect(await link("https://registry.example.com/budi-ani")).toBe("ok");
    for (const bad of ["http://registry.example.com", "javascript:alert(1)", "registry"]) expect(await link(bad)).toBe("gift_url_invalid");
    expect(await send(page, "/gifts", { kind: "bank", provider: "BCA", accountNumber: "123" })).toBe("invalid_input");
    const shown = await html("/u/hadiah");
    expect(shown).toMatch(/<a href="https:\/\/registry\.example\.com\/budi-ani"[^>]*rel="noopener noreferrer"/);
    expect(shown).toContain(">registry.example.com<");
  });
});

describe("T-025 guests per event", () => {
  test("a private event shows only on the links of invited guests", async () => {
    const page = await wedding("per-acara");
    expect(await send(page, "/recipients", { name: "Paman", eventIds: [page.akad] })).toBe("ok");
    await send(page, "/recipients", { name: "Teman" });
    const [uncle, friend] = [await guest(page, "Paman"), await guest(page, "Teman")];
    expect(uncle.eventIds).toEqual([page.akad]);

    const invited = await html(uncle.path);
    expect(invited).toContain("Gedung Akad");
    expect(invited).toContain(`/calendar/${page.akad}?to=${uncle.code}`);
    expect(invited).toContain('data-countdown="2027-02-13T01:00:00.000Z"');
    for (const path of ["/u/per-acara", friend.path]) {
      const other = await html(path);
      expect(other).toContain("Gedung Resepsi");
      expect(other).toContain("Tamu pria dan wanita terpisah");
      expect(other).not.toContain("Akad");
      expect(other).toContain('data-countdown="2027-02-13T12:00:00.000Z"');
    }

    const calendar = `/u/per-acara/calendar/${page.akad}`;
    expect((await h.request(`${calendar}?to=${uncle.code}`)).status).toBe(200);
    expect((await h.request(calendar)).status).toBe(404);
    expect((await h.request(`${calendar}?to=${friend.code}`)).status).toBe(404);
    expect(await (await h.request(previewOf(page.editor), { cookie: page.cookie })).text()).toContain("Gedung Akad");
  });

  test("the invitation can be changed later and given to a whole import", async () => {
    const page = await wedding("ubah-acara");
    await h.request(`${page.editor}/recipients/import`, { cookie: page.cookie, json: { lines: "Ani\nBayu", eventIds: [page.akad] } });
    expect((await guests(page)).map((row) => row.eventIds)).toEqual([[page.akad], [page.akad]]);
    const ani = await guest(page, "Ani");
    expect(await send(page, `/recipients/${ani.id}`, { name: "Ani", eventIds: [] }, "PUT")).toBe("ok");
    expect(await html(ani.path)).not.toContain("Akad");
    expect(await html((await guest(page, "Bayu")).path)).toContain("Gedung Akad");
  });

  test("open events, other pages' events and other pages' guests are refused", async () => {
    const page = await wedding("acara-milik");
    const other = await wedding("acara-lain");
    await send(page, "/recipients", { name: "Paman" });
    const { id } = await guest(page, "Paman");
    for (const eventIds of [[page.reception], [other.akad], [page.akad, other.akad]]) {
      expect(await send(page, `/recipients/${id}`, { name: "Paman", eventIds }, "PUT")).toBe("invalid_input");
      expect(await send(page, "/recipients", { name: "X", eventIds })).toBe("invalid_input");
    }
    expect((await h.request(`${other.editor}/recipients/${id}`, { method: "PUT", cookie: other.cookie, json: { name: "X", eventIds: [other.akad] } })).status).toBe(404);
    expect((await guests(page)).map((row) => row.eventIds)).toEqual([[]]);
  });

  test("deleting guest data removes the invitations and the food notes", async () => {
    const page = await wedding("hapus-tamu", { askFoodNote: true });
    await send(page, "/recipients", { name: "Paman", eventIds: [page.akad] });
    const { code } = await guest(page, "Paman");
    await h.request("/u/hapus-tamu/rsvp", { form: { to: code, attendance: "yes", pax: "1", foodNote: "vegetarian" } });
    const left = () =>
      h.db
        .prepare("SELECT (SELECT COUNT(*) FROM recipient_events WHERE event_id = ?1) + (SELECT COUNT(*) FROM rsvps r JOIN pages p ON p.id = r.page_id WHERE p.slug = 'hapus-tamu') AS n")
        .bind(page.akad)
        .first("n");
    expect(await left()).toBe(2);
    expect(await send(page, "/guest-data/delete", { confirm: true })).toBe("ok");
    expect(await left()).toBe(0);
  });
});

test("a duplicate keeps the deadline, the food question, notes and private events", async () => {
  const page = await wedding("asal", { rsvpDeadline: "2027-02-01", askFoodNote: true });
  const { id } = await (await h.request(`${page.editor}/duplicate`, { cookie: page.cookie, json: { slug: "salinan" } })).json<{ id: number }>();
  expect(await (await h.request(`/api/v1/pages/${id}`, { cookie: page.cookie })).json()).toMatchObject({
    page: { rsvpDeadline: "2027-02-01", askFoodNote: true },
    content: { events: [{ title: "Akad", isPrivate: true }, { title: "Resepsi", isPrivate: false, note: "Tamu pria dan wanita terpisah" }] },
  });
});
