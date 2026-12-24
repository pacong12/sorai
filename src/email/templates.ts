import { brand } from "../config/brand";
import type { Mail } from "./mailer";

type Recipient = { name: string; email: string };

const HTML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);

function linkMail(to: Recipient, subject: string, intro: string, action: string, url: string): Mail {
  const outro = "Abaikan email ini kalau Anda tidak memintanya.";
  return {
    to: to.email,
    subject,
    text: `Halo ${to.name},\n\n${intro}\n${url}\n\n${outro}\n\n${brand.name}`,
    html: `<p>Halo ${escapeHtml(to.name)},</p><p>${escapeHtml(intro)}</p><p><a href="${escapeHtml(url)}">${escapeHtml(action)}</a></p><p>${escapeHtml(outro)}</p><p>${escapeHtml(brand.name)}</p>`,
  };
}

export const resetPasswordMail = (to: Recipient, url: string) =>
  linkMail(to, `Atur ulang kata sandi ${brand.name}`, "Buka link ini untuk membuat kata sandi baru. Link berlaku 1 jam.", "Buat kata sandi baru", url);

export const verifyEmailMail = (to: Recipient, url: string) =>
  linkMail(to, `Konfirmasi email ${brand.name}`, "Buka link ini untuk mengonfirmasi email Anda. Link berlaku 24 jam.", "Konfirmasi email", url);
