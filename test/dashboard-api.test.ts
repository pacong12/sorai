import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { createHarness, TEST_PASSWORD, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

async function setRole(email: string, role: string) {
  await h.db.prepare("UPDATE user SET platform_role = ? WHERE email = ?").bind(role, email).run();
}

describe("T-009 dashboard API", () => {
  test("every endpoint answers 401 JSON without a session", async () => {
    for (const path of ["/api/v1/session", "/api/v1/pages", "/api/v1/admin/overview"]) {
      const res = await h.request(path);
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: "unauthenticated" });
    }
  });

  test("pages lists only the caller's own pages", async () => {
    const owner = await h.signUp("api-owner@example.com");
    await h.createPage(owner, "birthday", "api-milik-saya");
    const other = await h.signUp("api-other@example.com");
    await h.createPage(other, "birthday", "api-milik-orang");
    const { pages } = await (await h.request("/api/v1/pages", { cookie: owner })).json<{ pages: { slug: string }[] }>();
    expect(pages.map((page) => page.slug)).toEqual(["api-milik-saya"]);
  });

  test("creating a page needs JSON with exactly occasion and slug, from our origin", async () => {
    const cookie = await h.signUp("api-create@example.com");
    expect((await h.request("/api/v1/pages", { cookie, form: { occasion: "wedding", slug: "api-form" } })).status).toBe(400);
    expect((await h.request("/api/v1/pages", { cookie, json: { occasion: "wedding", slug: "api-extra", userId: "x" } })).status).toBe(400);
    expect((await h.request("/api/v1/pages", { cookie, json: { occasion: "funeral", slug: "api-unknown" } })).status).toBe(422);
    expect((await h.request("/api/v1/pages", { cookie, json: { occasion: "wedding", slug: "api-csrf" }, origin: "https://evil.test" })).status).toBe(403);
    expect((await h.request("/api/v1/pages", { cookie, json: { occasion: "wedding", slug: "api-no-origin" }, origin: null })).status).toBe(403);
    const res = await h.request("/api/v1/pages", { cookie, json: { occasion: "wedding", slug: "api-ok" } });
    expect(res.status).toBe(201);
    const { editorUrl } = await res.json<{ editorUrl: string }>();
    expect((await h.request(editorUrl, { cookie })).status).toBe(200);
  });

  test("the admin overview is 404 for customers and open to both staff roles", async () => {
    const cookie = await h.signUp("api-staff@example.com");
    expect((await h.request("/api/v1/admin/overview", { cookie })).status).toBe(404);
    for (const role of ["support_admin", "super_admin"]) {
      await setRole("api-staff@example.com", role);
      const res = await h.request("/api/v1/admin/overview", { cookie });
      expect(res.status).toBe(200);
      expect(Object.keys(await res.json<Record<string, number>>()).sort()).toEqual(["draftPages", "publishedPages", "recipients", "rsvps", "users"]);
    }
  });

  test("an unknown stored role falls back to customer", async () => {
    const cookie = await h.signUp("api-odd-role@example.com");
    await setRole("api-odd-role@example.com", "root");
    const { user } = await (await h.request("/api/v1/session", { cookie })).json<{ user: { platformRole: string } }>();
    expect(user.platformRole).toBe("customer");
    expect((await h.request("/api/v1/admin/overview", { cookie })).status).toBe(404);
  });

  test("changing the password needs the current one and keeps this session", async () => {
    const cookie = await h.signUp("api-password@example.com");
    const newPassword = crypto.randomUUID();
    const wrong = await h.request("/api/v1/account/password", { cookie, json: { currentPassword: crypto.randomUUID(), newPassword } });
    expect(wrong.status).toBe(400);
    const res = await h.request("/api/v1/account/password", { cookie, json: { currentPassword: TEST_PASSWORD, newPassword } });
    expect(res.status).toBe(200);
    const fresh = res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") || cookie;
    expect((await h.request("/api/v1/session", { cookie: fresh })).status).toBe(200);
    expect((await h.request("/api/v1/auth/login", { json: { email: "api-password@example.com", password: newPassword }, ip: "198.51.100.9" })).status).toBe(200);
  });
});

describe("T-011 sign-in API", () => {
  test("login answers JSON and sets the session cookie", async () => {
    await h.signUp("api-login@example.com");
    const res = await h.request("/api/v1/auth/login", { json: { email: "API-LOGIN@example.com", password: TEST_PASSWORD }, ip: "198.51.100.20" });
    expect(res.status).toBe(200);
    const cookie = res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    expect((await h.request("/api/v1/session", { cookie })).status).toBe(200);
  });

  test("a wrong password, a form body or an extra key is refused without a cookie", async () => {
    await h.signUp("api-login-bad@example.com");
    const wrong = await h.request("/api/v1/auth/login", { json: { email: "api-login-bad@example.com", password: crypto.randomUUID() }, ip: "198.51.100.21" });
    expect(wrong.status).toBe(401);
    expect(await wrong.json()).toEqual({ error: "login_failed" });
    expect(wrong.headers.getSetCookie()).toEqual([]);
    expect((await h.request("/api/v1/auth/login", { form: { email: "api-login-bad@example.com", password: TEST_PASSWORD } })).status).toBe(400);
    const extra = { email: "api-login-bad@example.com", password: TEST_PASSWORD, role: "super_admin" };
    expect((await h.request("/api/v1/auth/login", { json: extra })).status).toBe(400);
    expect((await h.request("/api/v1/auth/register", { json: { name: "X", email: "api-reg-extra@example.com", password: TEST_PASSWORD, platformRole: "super_admin" } })).status).toBe(400);
  });

  test("register refuses short passwords and needs our origin", async () => {
    expect((await h.request("/api/v1/auth/register", { json: { name: "X", email: "api-short@example.com", password: crypto.randomUUID().slice(0, 7) } })).status).toBe(400);
    expect((await h.request("/api/v1/auth/register", { json: { name: "X", email: "api-noorigin@example.com", password: TEST_PASSWORD }, origin: null })).status).toBe(403);
  });
});

describe("T-009 SPA serving", () => {
  test("app routes fall back to index.html, built files are served as-is", async () => {
    const page = await h.request("/app/admin");
    expect(await page.text()).toBe("asset:/app/");
    expect(page.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(page.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(await (await h.request("/app/assets/index.js")).text()).toBe("asset:/app/assets/index.js");
  });

  test("the old dashboard list redirects to the SPA", async () => {
    const cookie = await h.signUp("spa-redirect@example.com");
    const res = await h.request("/dashboard", { cookie });
    expect(res.headers.get("Location")).toBe("/app/");
  });
});
