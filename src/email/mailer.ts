import { brand } from "../config/brand";

export type Mail = { to: string; subject: string; text: string; html: string; /** Resend drops a second email with the same key. */ idempotencyKey?: string; headers?: Record<string, string> };
export type Mailer = (mail: Mail) => Promise<void>;

const RESEND_URL = "https://api.resend.com/emails";

export function resendMailer(apiKey: string, from: string, send: typeof fetch = fetch): Mailer {
  return async (mail) => {
    const res = await send(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", ...(mail.idempotencyKey ? { "Idempotency-Key": mail.idempotencyKey } : {}) },
      body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html, ...(mail.headers ? { headers: mail.headers } : {}) }),
    });
    if (!res.ok) throw new Error(`Resend rejected the email: ${res.status}`);
  };
}

/** Local dev without a Resend key: print the mail so its link can be opened from the terminal. */
const consoleMailer: Mailer = async (mail) => {
  console.info(`[mail] to=${mail.to} subject=${mail.subject}\n${mail.text}`);
};

const missingKeyMailer: Mailer = async () => {
  throw new Error("RESEND_API_KEY is not set; email is only printed on localhost");
};

type MailEnv = { BASE_URL: string; RESEND_API_KEY?: string; EMAIL_FROM?: string };

export function mailerFromEnv(env: MailEnv): Mailer {
  if (env.RESEND_API_KEY) return resendMailer(env.RESEND_API_KEY, env.EMAIL_FROM ?? `${brand.name} <${brand.supportEmail}>`);
  return new URL(env.BASE_URL).hostname === "localhost" ? consoleMailer : missingKeyMailer;
}
