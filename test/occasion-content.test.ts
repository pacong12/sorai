import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { contentOf, DETAIL_SPECS, OCCASION_CONTENT, parseOccasionDetails, partBeforeGallery } from "../src/domain/occasion-content";
import { isOccasion, OCCASIONS } from "../src/domain/occasions";
import { LOCALE_CODES } from "../src/i18n/locales";
import { publicMessages } from "../src/i18n/public-messages";
import { starterText } from "../src/i18n/starter-texts";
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

const occasions = Object.keys(OCCASIONS).filter(isOccasion);
const invitations = occasions.filter((occasion) => OCCASIONS[occasion].kind === "invitation");

describe("T-030 content per occasion", () => {
  test("no two invitations place their photos the same way, and none loses a common part", () => {
    const places = invitations.map((occasion) => {
      const { cover, peoplePhotos, parts } = OCCASION_CONTENT[occasion];
      expect([...parts]).toEqual(expect.arrayContaining(["opening", "people", "countdown", "events", "stories", "gallery", "gifts"]));
      expect(new Set(parts).size).toBe(parts.length);
      return `${cover.frame} ${cover.place} ${peoplePhotos}`;
    });
    expect(new Set(places).size).toBe(invitations.length);
    expect(partBeforeGallery("wedding")).toBe("stories");
    expect(partBeforeGallery("birthday")).toBe("people");
    expect(partBeforeGallery("gathering")).toBe("people");
    expect(partBeforeGallery("syukuran")).toBe("events");
    expect(partBeforeGallery("birthday_card")).toBeUndefined();
  });

  test("details are cleaned, and wrong or foreign ones are refused", () => {
    expect(parseOccasionDetails("aqiqah", { birthDate: "2027-01-05", birthWeight: "03200", prayer: "  " })).toEqual({ ok: true, value: { birthDate: "2027-01-05", birthWeight: "3200" } });
    expect(parseOccasionDetails("gathering", { contactPhone: "0812-3456-7890" })).toEqual({ ok: true, value: { contactPhone: "+6281234567890" } });
    for (const [occasion, key, value] of [
      ["aqiqah", "birthDate", "2027-02-31"],
      ["aqiqah", "birthWeight", "berat"],
      ["anniversary", "years", "0"],
      ["graduation", "campus", "x".repeat(DETAIL_SPECS.campus.max + 1)],
      ["wedding", "campus", "UI"],
      ["eid_fitr", "quote", "x"],
      ["wedding", "constructor", "x"],
    ] as const) expect(parseOccasionDetails(occasion, { [key]: value })).toEqual({ ok: false, key });
  });

  test("every language has example texts and a title for each part", () => {
    for (const locale of LOCALE_CODES) {
      expect(publicMessages(locale).details.years(25)).toContain("25");
      for (const occasion of occasions) {
        const { opening, closing, message, events } = starterText(locale, occasion);
        if (OCCASIONS[occasion].kind === "card") expect(message).not.toBe("");
        else expect([opening !== "", closing !== "", events.length > 1]).toEqual([true, true, true]);
      }
    }
  });

  test("a gathering shows its programme, what to bring and the contact, escaped and in its own order", async () => {
    const cookie = await h.signUp("isi-gathering@example.com");
    const editor = await h.createPage(cookie, "gathering", "isi-gathering");
    const save = (json: Record<string, string>) => outcome(h.request(`${editor}/occasion-details`, { method: "PUT", cookie, json }));
    expect(await save({ quote: "x" })).toBe("invalid_input");
    expect(await save({ contactPhone: "123" })).toBe("phone_invalid");
    expect(await save({ agenda: "08.00 Registrasi\n\n09.00 <b>Games</b>", bring: "Topi", contactName: "Rina", contactPhone: "+65 9123 4567" })).toBe("ok");
    const stranger = await h.signUp("isi-orang-lain@example.com");
    expect((await h.request(`${editor}/occasion-details`, { method: "PUT", cookie: stranger, json: {} })).status).toBe(404);

    const html = await (await h.request(previewOf(editor), { cookie })).text();
    const order = ["Susunan acara", "08.00 Registrasi", "09.00 &lt;b&gt;Games", "Yang perlu dibawa", "Kontak panitia", "https://wa.me/6591234567"].map((text) => html.indexOf(text));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(html).not.toContain("style=");

    const { id } = await (await h.request(`${editor}/duplicate`, { cookie, json: { slug: "isi-gathering-2" } })).json<{ id: number }>();
    const copy = await (await h.request(`/api/v1/pages/${id}`, { cookie })).json<{ page: { details: Record<string, string> } }>();
    expect(copy.page.details.bring).toBe("Topi");
  });

  test("on the long page the cover photo hangs where the occasion puts it", async () => {
    const cookie = await h.signUp("posisi-foto@example.com");
    for (const occasion of ["wedding", "aqiqah", "graduation", "gathering"] as const) {
      const slug = `posisi-${occasion}`;
      const editor = await h.createPage(cookie, occasion, slug);
      await h.db.prepare("INSERT INTO media (page_id, kind, storage_key, mime, bytes, created_at) SELECT id, 'cover', ?, 'image/png', 1, '2027-01-01T00:00:00.000Z' FROM pages WHERE slug = ?").bind(`foto-${occasion}`, slug).run();
      await h.db.prepare("UPDATE pages SET format = 'scroll' WHERE slug = ?").bind(slug).run();
      const html = await (await h.request(previewOf(editor), { cookie })).text();
      const { frame, place } = contentOf(occasion).cover;
      expect(html).toContain(`data-cover-photo="${frame}-${place}"`);
      expect(html.indexOf("data-cover-photo") < html.indexOf("<h1")).toBe(place === "above");
    }
  });
});
