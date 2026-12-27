import { formatMoney } from "../domain/money";
import type { Currency } from "../domain/regions";
import { brand } from "../config/brand";
import { emailMessages, type EmailMessages } from "../i18n/email-messages";
import { contactTexts } from "../i18n/contact-texts";
import { inviteMailTexts } from "../i18n/invite-mail-texts";
import { cardMailTexts } from "../i18n/card-mail-texts";
import { planMailTexts } from "../i18n/plan-mail-texts";
import { type Locale, textDirection } from "../i18n/locales";
import type { Mail } from "./mailer";

type Recipient = { name: string; email: string };
type Body = {
  subject: string;
  paragraphs: string[];
  rows?: [label: string, value: string][];
  /** Shown in full, because it is meant to be copied. */
  address?: { intro: string; url: string };
  action: { label: string; url: string };
  footer?: string;
  /** Under an email to someone without an account: why it came, and who sends it. */
  about?: string;
  /** Under an email that was asked for: why it came, how to stop it, and who sends it. */
  stop?: { why: string; label: string; url: string };
};

const HTML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);

const ACCENT = "#cc0063";
const INK = "#430d45";
const SENDER = `${brand.company.name}, ${brand.company.address}`;

/** Mail programs ignore style sheets, so the styles stand on the elements. */
function compose(to: Recipient, locale: Locale, m: EmailMessages, { subject, paragraphs, rows = [], address, action, footer, about, stop }: Body): Mail {
  const paragraph = (text: string) => `<p style="margin:0 0 16px">${escapeHtml(text)}</p>`;
  const link = (url: string, label: string, style: string) => `<a href="${escapeHtml(url)}" style="${style}">${escapeHtml(label)}</a>`;
  const table = rows.map(([label, value]) => `<tr><td style="padding:4px 0;padding-inline-end:24px;color:#6b6470">${escapeHtml(label)}</td><td style="padding:4px 0;font-weight:600"><bdi>${escapeHtml(value)}</bdi></td></tr>`).join("");
  return {
    to: to.email,
    // A line break in a page title must not end the header.
    subject: `${subject} | ${brand.name}`.replace(/\s+/g, " "),
    text: [
      ...(to.name ? [m.hello(to.name)] : []),
      ...paragraphs,
      ...(rows.length > 0 ? [rows.map(([label, value]) => `${label}: ${value}`).join("\n")] : []),
      ...(address ? [`${address.intro}\n${address.url}`] : []),
      ...(address?.url === action.url ? [] : [`${action.label}:\n${action.url}`]),
      ...(footer ? [footer] : []),
      ...(about ? [`${about}\n${SENDER}`] : []),
      ...(stop ? [`${stop.why}\n${stop.label}: ${stop.url}\n${SENDER}`] : []),
      brand.name,
    ].join("\n\n"),
    html: [
      `<!doctype html><html lang="${locale}" dir="${textDirection(locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>`,
      `<body style="margin:0;padding:24px 16px;background:#f7f2f4;color:#2b2430;font:16px/1.6 -apple-system,'Segoe UI',Roboto,Arial,sans-serif">`,
      `<div style="max-width:520px;margin:0 auto;padding:28px;background:#ffffff;border-radius:12px">`,
      // The name stands beside the picture as text: many mail programs hide pictures at first.
      `<p style="margin:0 0 24px;font-size:24px;line-height:40px;font-weight:700;color:${INK}"><img src="${escapeHtml(new URL(brand.icon, action.url).href)}" alt="" width="40" height="40" style="border:0;vertical-align:middle;margin-inline-end:12px">${escapeHtml(brand.name)}</p>`,
      to.name && paragraph(m.hello(to.name)),
      ...paragraphs.map(paragraph),
      table && `<table role="presentation" style="margin:0 0 16px;border-collapse:collapse;text-align:start">${table}</table>`,
      address && `<p style="margin:0 0 16px">${escapeHtml(address.intro)}<br><bdi dir="ltr">${link(address.url, address.url, `color:${ACCENT};word-break:break-all`)}</bdi></p>`,
      `<p style="margin:0 0 16px">${link(action.url, action.label, `display:inline-block;padding:10px 20px;background:${ACCENT};color:#ffffff;border-radius:8px;text-decoration:none;font-weight:600`)}</p>`,
      footer && `<p style="margin:0;font-size:14px;color:#6b6470">${escapeHtml(footer)}</p>`,
      about && `<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #eadfe4;font-size:13px;color:#6b6470">${escapeHtml(about)}<br>${escapeHtml(SENDER)}</p>`,
      stop && `<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #eadfe4;font-size:13px;color:#6b6470">${escapeHtml(stop.why)} ${link(stop.url, stop.label, "color:#6b6470")}<br>${escapeHtml(SENDER)}</p>`,
      "</div></body></html>",
    ]
      .filter(Boolean)
      .join(""),
    // Lets Gmail and others show their own stop button, which posts to the same address.
    ...(stop ? { headers: { "List-Unsubscribe": `<${stop.url}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}),
  };
}

export function resetPasswordMail(to: Recipient, locale: Locale, url: string): Mail {
  const m = emailMessages(locale);
  return compose(to, locale, m, { subject: m.reset.subject, paragraphs: [m.reset.intro], action: { label: m.reset.action, url }, footer: m.ignore });
}

export function verifyEmailMail(to: Recipient, locale: Locale, url: string): Mail {
  const m = emailMessages(locale);
  return compose(to, locale, m, { subject: m.verify.subject, paragraphs: [m.verify.intro], action: { label: m.verify.action, url }, footer: m.ignore });
}

type Payment = { receipt: string; title: string; totalAmount: number; currency: Currency; receiptUrl: string; /** undefined while the page is still a draft */ pageUrl: string | undefined };

export function paymentMail(to: Recipient, locale: Locale, { receipt, title, totalAmount, currency, receiptUrl, pageUrl }: Payment): Mail {
  const m = emailMessages(locale);
  return compose(to, locale, m, {
    subject: m.payment.subject(receipt),
    paragraphs: [m.payment.intro, ...(pageUrl ? [] : [m.payment.draft])],
    rows: [
      [m.payment.receipt, receipt],
      [m.payment.page, title],
      [m.payment.total, formatMoney(totalAmount, currency, locale)],
    ],
    ...(pageUrl ? { address: { intro: m.payment.live, url: pageUrl } } : {}),
    action: { label: m.payment.action, url: receiptUrl },
  });
}

export function publishedMail(to: Recipient, locale: Locale, title: string, url: string): Mail {
  const m = emailMessages(locale);
  return compose(to, locale, m, { subject: m.published.subject(title), paragraphs: [], address: { intro: m.published.intro(title), url }, action: { label: m.published.action, url } });
}

export function passwordChangedMail(to: Recipient, locale: Locale, url: string): Mail {
  const m = emailMessages(locale);
  return compose(to, locale, m, { subject: m.password.subject, paragraphs: [m.password.intro, m.password.warning], action: { label: m.password.action, url } });
}

export function guestDataMail(to: Recipient, locale: Locale, title: string, deletedAt: string, url: string): Mail {
  const m = emailMessages(locale);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(new Date(deletedAt));
  return compose(to, locale, m, { subject: m.guestData.subject(title), paragraphs: [m.guestData.intro(title, date), m.guestData.keep], action: { label: m.guestData.action, url } });
}

export type Reminder = { kind: "draft" | "again" | "birthday"; title?: string; /** A date; only its day and month are shown. */ day?: string; url: string; stopUrl: string };

/** T-089: only for people who asked for tips and reminders. */
export function reminderMail(to: Recipient, locale: Locale, { kind, title = "", day, url, stopUrl }: Reminder): Mail {
  const texts = contactTexts(locale);
  const date = day ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${day.slice(0, 10)}T00:00:00Z`)) : "";
  const fill = (text: string) => text.replaceAll("{d}", () => date).replaceAll("{t}", () => title);
  const { subject, intro, action } = texts[kind];
  return compose(to, locale, emailMessages(locale), { subject: fill(subject), paragraphs: [fill(intro)], action: { label: action, url }, stop: { why: texts.why, label: texts.stop, url: stopUrl } });
}

type DuePayment = { vendor: string; label: string; amount: number; currency: string; dueOn: string };

/** T-122: only to the owner of the plan, whose own words it repeats. */
export function planPaymentMail(to: Recipient, locale: Locale, { vendor, label, amount, currency, dueOn }: DuePayment, url: string): Mail {
  const texts = planMailTexts(locale);
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${dueOn}T00:00:00Z`));
  const fill = (text: string) => text.replaceAll("{d}", () => day);
  const total = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
  return compose(to, locale, emailMessages(locale), { subject: fill(texts.subject), paragraphs: [fill(texts.intro)], rows: [[texts.vendor, vendor], [texts.purpose, label], [texts.amount, total]], action: { label: texts.action, url }, footer: texts.stop });
}

/** Mail programs turn an address inside a name into a link, which would make this email useful for spam. */
const LOOKS_LIKE_LINK = /[\w-]\.[a-z]{2,}|:\/\/|@/i;
const NAME_LENGTH = 60;

const safeName = (written: string): string | null => {
  const name = written.replace(/\s+/g, " ").trim();
  return name && name.length <= NAME_LENGTH && !LOOKS_LIKE_LINK.test(name) ? name : null;
};

/** T-114: to someone who may have no account. Of the owner's own words it carries the name alone, not the title of the page. */
export function inviteMail(email: string, locale: Locale, ownerName: string, url: string): Mail {
  const texts = inviteMailTexts(locale);
  const name = safeName(ownerName);
  return compose({ name: "", email }, locale, emailMessages(locale), {
    subject: name ? texts.subject(name) : texts.subjectSomeone,
    paragraphs: [texts.intro],
    action: { label: texts.action, url },
    about: texts.about(brand.supportEmail),
  });
}

/** T-097: to someone without an account. Of the sender's own words it carries the name alone. */
export function cardMail(email: string, locale: Locale, senderName: string, url: string): Mail {
  const texts = cardMailTexts(locale);
  const sender = safeName(senderName);
  return compose({ name: "", email }, locale, emailMessages(locale), {
    subject: sender ? texts.from(sender) : texts.fromSomeone,
    paragraphs: [texts.intro],
    action: { label: texts.action, url },
    about: texts.about(brand.supportEmail),
  });
}
