import { afterAll, beforeAll, expect, setDefaultTimeout, test } from "bun:test";
import { LOCALE_CODES } from "../src/i18n/locales";
import { siteMessages } from "../src/i18n/site-messages";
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

const demosOn = async (path: string) => [...(await (await h.request(path)).text()).matchAll(/data-demo="([^"]+)"/g)].map((match) => match[1] ?? "");

test("T-100: every card of a moment or template plays a demo that exists and may be framed by us", async () => {
  const landing = await demosOn("/");
  const catalog = await demosOn("/catalog/valentine");
  expect(landing.length).toBeGreaterThan(20);
  expect(catalog.length).toBeGreaterThan(5);
  for (const path of new Set([...landing, ...catalog])) {
    const res = await h.request(path);
    expect([path, res.status]).toEqual([path, 200]);
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'self'");
  }
});

test("T-100: each feature has its small scene in every language, hidden from screen readers", async () => {
  for (const locale of LOCALE_CODES) {
    expect(siteMessages(locale).features).toHaveLength(6);
    const html = await (await h.request(`/?lang=${locale}`)).text();
    // Six features and three steps.
    expect(html.match(/data-mini/g)).toHaveLength(9);
    expect(html.match(/data-mini(="[^"]*")? aria-hidden="true"/g)).toHaveLength(9);
  }
});

