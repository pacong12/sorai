import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { configuredProviders } from "../src/auth/social-providers";
import { BASE_URL, createHarness, type Harness } from "./harness";

let h: Harness;
const SLOW_MS = 60_000;
setDefaultTimeout(SLOW_MS);
beforeAll(async () => {
  h = await createHarness();
}, SLOW_MS);
afterAll(async () => {
  await h.dispose();
}, SLOW_MS);

describe("T-012 social providers", () => {
  test("a provider is offered only with both its client id and secret", () => {
    expect(Object.keys(configuredProviders({}))).toEqual([]);
    expect(Object.keys(configuredProviders({ GOOGLE_CLIENT_ID: "id" }))).toEqual([]);
    expect(Object.keys(configuredProviders({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "s", APPLE_CLIENT_ID: "a", APPLE_CLIENT_SECRET: "b" }))).toEqual([
      "google",
      "apple",
    ]);
  });

  test("the sign-in screen learns which providers are configured", async () => {
    expect(await (await h.request("/api/v1/auth/providers")).json()).toEqual({ providers: ["google"] });
  });
});

describe("T-012 social sign-in flow", () => {
  test("starting Google sign-in returns the consent URL and sets the state cookie", async () => {
    const res = await h.request("/api/v1/auth/social/google", { json: {} });
    expect(res.status).toBe(200);
    const url = new URL((await res.json<{ url: string }>()).url);
    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("client_id")).toBe("test-google-client");
    expect(url.searchParams.get("redirect_uri")).toBe(`${BASE_URL}/api/auth/callback/google`);
    expect(url.searchParams.get("state")).toBeTruthy();
    expect(res.headers.getSetCookie().length).toBeGreaterThan(0);
  });

  test("unconfigured or unknown providers are 404, and a foreign origin is 403", async () => {
    expect((await h.request("/api/v1/auth/social/apple", { json: {} })).status).toBe(404);
    expect((await h.request("/api/v1/auth/social/github", { json: {} })).status).toBe(404);
    expect((await h.request("/api/v1/auth/social/google", { json: {}, origin: "https://evil.test" })).status).toBe(403);
  });

  test("a callback without a valid state goes back to the sign-in screen with an error", async () => {
    const res = await h.request("/api/auth/callback/google?code=palsu&state=palsu");
    expect(res.status).toBe(302);
    const location = new URL(res.headers.get("Location") ?? "", BASE_URL);
    expect(location.pathname).toBe("/app/login");
    expect(location.searchParams.get("error")).toBeTruthy();
    expect(res.headers.getSetCookie().some((cookie) => cookie.includes("session_token=") && !cookie.includes("Max-Age=0"))).toBe(false);
  });

  test("Apple's cross-site form_post callback reaches Better Auth instead of the CSRF guard", async () => {
    const res = await h.request("/api/auth/callback/apple", { form: { code: "palsu", state: "palsu" }, origin: "https://appleid.apple.com" });
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toContain("/api/auth/callback/apple?");
  });

  test("the rest of Better Auth's HTTP API stays closed", async () => {
    expect((await h.request("/api/auth/sign-in/social", { json: { provider: "google" } })).status).toBe(404);
    expect((await h.request("/api/auth/list-accounts")).status).toBe(404);
  });
});
