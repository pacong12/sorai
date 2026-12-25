import { describe, expect, test } from "bun:test";
import { resendMailer } from "../src/email/mailer";
import { resetPasswordMail } from "../src/email/templates";

describe("F-31 email delivery", () => {
  test("Resend receives one recipient, both bodies and the bearer key", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fakeFetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response("{}", { status: 200 });
    }) as typeof fetch;
    await resendMailer("re_test", "Wrenletters <hello@wrenletters.online>", fakeFetch)(resetPasswordMail({ name: "Ani", email: "ani@example.com" }, "id", "https://wrenletters.online/reset-password?token=t"));
    expect(calls[0]?.url).toBe("https://api.resend.com/emails");
    expect(new Headers(calls[0]?.init.headers).get("Authorization")).toBe("Bearer re_test");
    const body = JSON.parse(String(calls[0]?.init.body));
    expect(body.to).toEqual(["ani@example.com"]);
    expect(body.text).toContain("https://wrenletters.online/reset-password?token=t");
  });

  test("a Resend error is raised, not swallowed", async () => {
    const failing = (async () => new Response("bad", { status: 422 })) as unknown as typeof fetch;
    await expect(resendMailer("re_test", "x@wrenletters.online", failing)(resetPasswordMail({ name: "A", email: "a@example.com" }, "id", "https://x"))).rejects.toThrow("422");
  });

  test("names are escaped in the HTML body", () => {
    const mail = resetPasswordMail({ name: "<b>Ani</b>", email: "a@example.com" }, "id", "https://x/?a=1&b=2");
    expect(mail.html).toContain("&lt;b&gt;Ani&lt;/b&gt;");
    expect(mail.html).toContain("a=1&amp;b=2");
    expect(mail.html).not.toContain("<b>Ani");
  });
});
