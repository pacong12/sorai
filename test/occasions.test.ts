import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { OCCASIONS, isOccasion } from "../src/domain/occasions";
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

const occasions = Object.keys(OCCASIONS).filter(isOccasion);
const msg = (res: Response) => new URL(res.headers.get("Location") ?? "", "http://x").searchParams.get("msg");

describe("T-005 occasions", () => {
  test("PRD §2 P0 and P1 occasions and the later five (T-091) are all offered", () => {
    expect(occasions.map(String).sort()).toEqual(
      [
        "anniversary",
        "aqiqah",
        "baby_shower",
        "birthday",
        "birthday_card",
        "christmas",
        "congratulations",
        "eid_fitr",
        "engagement",
        "gathering",
        "graduation",
        "housewarming",
        "khitanan",
        "lunar_new_year",
        "mothers_day",
        "new_year",
        "syukuran",
        "thank_you",
        "valentine",
        "wedding",
      ].sort(),
    );
  });

  test("BR-07 every occasion has an active template of its own kind", async () => {
    const cookie = await h.signUp("momen@example.com");
    for (const occasion of occasions) {
      const slug = `momen-${occasion.replaceAll("_", "-")}`;
      const res = await h.request("/api/v1/pages", { cookie, json: { occasion, slug } });
      expect({ occasion, status: res.status }).toEqual({ occasion, status: 201 });
      const row = await h.db
        .prepare("SELECT p.kind, t.kind AS template_kind FROM pages p JOIN templates t ON t.id = p.template_id WHERE p.slug = ?")
        .bind(slug)
        .first<{ kind: string; template_kind: string }>();
      expect(row?.kind).toBe(OCCASIONS[occasion].kind);
      expect(row?.template_kind).toBe(OCCASIONS[occasion].kind);
    }
  });

  test("people roles follow the occasion", async () => {
    const cookie = await h.signUp("peran@example.com");
    const anniversary = await h.createPage(cookie, "anniversary", "peran-anniversary");
    expect(await outcome(h.request(`${anniversary}/people`, { cookie, json: { role: "partner", fullName: "Rina" } }))).toBe("ok");
    expect(await outcome(h.request(`${anniversary}/people`, { cookie, json: { role: "groom", fullName: "Budi" } }))).toBe("invalid_input");
    const christmas = await h.createPage(cookie, "christmas", "peran-natal");
    expect(await outcome(h.request(`${christmas}/people`, { cookie, json: { role: "partner", fullName: "Rina" } }))).toBe("not_found");
  });

  test("a published card uses its occasion's theme", async () => {
    const cookie = await h.signUp("tema@example.com");
    const editor = await h.createPage(cookie, "lunar_new_year", "tema-imlek");
    const { page } = await (await h.request(editor, { cookie })).json<{ page: { lockVersion: number } }>();
    await h.request(`${editor}/details`, {
      method: "PUT",
      cookie,
      json: { lockVersion: page.lockVersion, title: "Gong Xi Fa Cai", senderName: "Keluarga Tan", message: "Semoga sehat dan sejahtera.", openingText: "", closingText: "", allowWishes: true },
    });
    expect(await outcome(h.request(`${editor}/publish`, { cookie, json: {} }))).toBe("ok");
    expect(await (await h.request("/u/tema-imlek")).text()).toContain('data-theme="china"');
  });
});
