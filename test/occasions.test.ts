import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { OCCASIONS, isOccasion } from "../src/domain/occasions";
import { createHarness, type Harness } from "./harness";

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
  test("PRD §2 P0 and P1 occasions are all offered", () => {
    expect(occasions.map(String).sort()).toEqual(
      [
        "anniversary",
        "aqiqah",
        "birthday",
        "birthday_card",
        "christmas",
        "congratulations",
        "eid_fitr",
        "gathering",
        "graduation",
        "khitanan",
        "lunar_new_year",
        "new_year",
        "syukuran",
        "thank_you",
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
    expect(msg(await h.request(`${anniversary}/people`, { cookie, form: { role: "partner", fullName: "Rina" } }))).toBe("ok_saved");
    expect(msg(await h.request(`${anniversary}/people`, { cookie, form: { role: "groom", fullName: "Budi" } }))).toBe("invalid_input");
    const christmas = await h.createPage(cookie, "christmas", "peran-natal");
    expect(msg(await h.request(`${christmas}/people`, { cookie, form: { role: "partner", fullName: "Rina" } }))).toBe("invalid_input");
  });

  test("a published card uses its occasion's theme", async () => {
    const cookie = await h.signUp("tema@example.com");
    const editor = await h.createPage(cookie, "lunar_new_year", "tema-imlek");
    const page = await (await h.request(editor, { cookie })).text();
    const lockVersion = /name="lockVersion" value="(\d+)"/.exec(page)?.[1] ?? "0";
    await h.request(`${editor}/details`, {
      cookie,
      form: { lockVersion, title: "Gong Xi Fa Cai", senderName: "Keluarga Tan", message: "Semoga sehat dan sejahtera.", openingText: "", closingText: "" },
    });
    expect(msg(await h.request(`${editor}/publish`, { cookie, form: {} }))).toBe("ok_published");
    expect(await (await h.request("/u/tema-imlek")).text()).toContain('data-theme="festive"');
  });
});
