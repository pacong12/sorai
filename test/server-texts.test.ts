import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { OCCASIONS, type Occasion } from "../src/domain/occasions";
import { defaultTitle } from "../src/i18n/default-titles";
import { LOCALE_CODES } from "../src/i18n/locales";
import { serverMessage, serverTexts } from "../src/i18n/server-texts";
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

const read = async (path: string, language: string) => (await h.request(path, { headers: { "accept-language": language } })).text();

describe("T-059 pages outside the site and the dashboard follow the reader's language", () => {
  test("not found, password help and their messages", async () => {
    for (const locale of LOCALE_CODES) {
      const m = serverTexts(locale);
      const lost = await read("/nothing-here", locale);
      expect(lost).toContain(`<html lang="${locale}"`);
      expect(lost).toContain(m.notFound.title);
      const forgot = await read("/forgot-password?msg=token_invalid", locale);
      expect(forgot).toContain(m.forgot.send);
      expect(forgot).toContain(m.codes.token_invalid);
      expect(await read("/reset-password?token=t", locale)).toContain(m.reset.intro);
    }
  });

  test("a made-up message code shows nothing", () => {
    expect(serverMessage(serverTexts("en"), "constructor")).toBeUndefined();
    expect(serverMessage(serverTexts("en"), undefined)).toBeUndefined();
  });

  test("a new page starts in its maker's language, with a title in it", async () => {
    const cookie = await h.signUp("bahasa@example.com");
    const create = async (slug: string, headers: Record<string, string>) => {
      const { id } = await (await h.request("/api/v1/pages", { cookie, headers, json: { occasion: "eid_fitr", slug } })).json<{ id: number }>();
      return h.db.prepare("SELECT locale, title FROM pages WHERE id = ?").bind(id).first<{ locale: string; title: string }>();
    };
    expect(await create("maker-de", { "accept-language": "de" })).toEqual({ locale: "de", title: defaultTitle("de", "eid_fitr") });
    expect(await create("maker-unknown", { "accept-language": "" })).toEqual({ locale: "en", title: "Eid Mubarak" });
  });

  test("every occasion has a title in every language", () => {
    for (const locale of LOCALE_CODES) for (const occasion of Object.keys(OCCASIONS) as Occasion[]) expect(defaultTitle(locale, occasion)).not.toBe("");
  });
});
