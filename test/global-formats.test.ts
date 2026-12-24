import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { formatEventTime } from "../src/domain/datetime";
import { isTimezone, TIMEZONES } from "../src/domain/timezones";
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

const msg = (res: Response) => new URL(res.headers.get("Location") ?? "", "http://x").searchParams.get("msg");
const event = (timezone: string) => ({ title: "Reception", startsAt: "2027-07-10T18:00", timezone, venueName: "Hall", address: "1 High St" });

async function wedding(slug: string) {
  const cookie = await h.signUp(`${slug}@example.com`);
  return { cookie, editor: await h.createPage(cookie, "wedding", slug) };
}

async function phones(slug: string): Promise<(string | null)[]> {
  const { results } = await h.db
    .prepare("SELECT r.phone FROM recipients r JOIN pages p ON p.id = r.page_id WHERE p.slug = ? ORDER BY r.id")
    .bind(slug)
    .all<{ phone: string | null }>();
  return results.map((row) => row.phone);
}

describe("T-024 time zones", () => {
  test("lists places under their current names only", () => {
    for (const zone of ["Asia/Jakarta", "Asia/Kolkata", "Europe/Kyiv", "America/New_York"]) expect(isTimezone(zone)).toBe(true);
    for (const zone of ["", "UTC", "+07:00", "Asia/Calcutta", "Asia/Nowhere"]) expect(isTimezone(zone)).toBe(false);
    // Every name we offer must be usable by the runtime.
    for (const zone of TIMEZONES) expect(() => new Intl.DateTimeFormat("en", { timeZone: zone })).not.toThrow();
  });

  test("an Indonesian page labels a foreign zone instead of leaving it out", () => {
    expect(formatEventTime("2027-07-10T18:00", "Europe/London")).toBe("Sabtu, 10 Juli 2027 · 18.00 – selesai GMT+1");
  });

  test("an event abroad is saved, preselected, and exported in UTC with daylight saving", async () => {
    const { cookie, editor } = await wedding("zona-london");
    await h.request(`${editor}/people`, { cookie, form: { role: "groom", fullName: "Budi" } });
    expect(msg(await h.request(`${editor}/events`, { cookie, form: event("Europe/London") }))).toBe("ok_saved");
    const html = await (await h.request(editor, { cookie })).text();
    // Once in the saved event's form, once as the default for the next event.
    expect(html.match(/<option value="Europe\/London" selected/g)).toHaveLength(2);
    expect(msg(await h.request(`${editor}/publish`, { cookie, form: {} }))).toBe("ok_published");
    const page = await (await h.request("/u/zona-london")).text();
    expect(page).toContain('data-countdown="2027-07-10T17:00:00.000Z"');
    const path = /\/u\/zona-london\/calendar\/\d+/.exec(page)?.[0] ?? "";
    expect(await (await h.request(path)).text()).toContain("DTSTART:20270710T170000Z");
  });

  test("an unknown zone is refused", async () => {
    const { cookie, editor } = await wedding("zona-salah");
    expect(msg(await h.request(`${editor}/events`, { cookie, form: event("Asia/Nowhere") }))).toBe("datetime_invalid");
  });
});

describe("T-024 phone numbers", () => {
  test("a local number follows the chosen country and + overrides it", async () => {
    const { cookie, editor } = await wedding("nomor-sg");
    expect(msg(await h.request(`${editor}/recipients`, { cookie, form: { name: "Mei", phone: "9123 4567", country: "SG" } }))).toBe("ok_imported");
    await h.request(`${editor}/recipients/import`, { cookie, form: { lines: "Lin, 8123 4567\nBudi, +62 812-3456-7890", country: "SG" } });
    expect(await phones("nomor-sg")).toEqual(["6591234567", "6581234567", "6281234567890"]);
    const html = await (await h.request(`${editor}/recipients`, { cookie })).text();
    expect(html.match(/<option value="SG" selected/g)).toHaveLength(2);
  });

  test("a number that does not fit the country, or an unknown country, saves nothing", async () => {
    const { cookie, editor } = await wedding("nomor-salah");
    expect(msg(await h.request(`${editor}/recipients`, { cookie, form: { name: "Mei", phone: "0812-3456-7890", country: "SG" } }))).toBe("phone_invalid");
    expect(msg(await h.request(`${editor}/recipients`, { cookie, form: { name: "Mei", phone: "", country: "XX" } }))).toBe("invalid_input");
    expect(await phones("nomor-salah")).toEqual([]);
  });
});
