const DESK_HOURS = 12;

async function hmac(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
  return Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
}

export const deskCookieName = (pageId: number) => `sorai_desk_${pageId}`;

/**
 * F-26: a receptionist's desk pass for one page. It is bound to the current PIN hash,
 * so changing or clearing the PIN signs every desk out.
 */
export async function issueDeskPass(secret: string, pageId: number, pinHash: string, nowIso: string): Promise<{ value: string; maxAge: number }> {
  const expires = Math.floor(Date.parse(nowIso) / 1000) + DESK_HOURS * 3600;
  const payload = `${pageId}.${expires}`;
  return { value: `${payload}.${await hmac(secret, `${payload}.${pinHash}`)}`, maxAge: DESK_HOURS * 3600 };
}

export async function deskPassValid(secret: string, pageId: number, pinHash: string | null, value: string | undefined, nowIso: string): Promise<boolean> {
  if (!pinHash || !value) return false;
  const match = /^(\d{1,12})\.(\d{1,12})\.([0-9a-f]{64})$/.exec(value);
  if (!match || Number(match[1]) !== pageId || Number(match[2]) * 1000 <= Date.parse(nowIso)) return false;
  const expected = await hmac(secret, `${match[1]}.${match[2]}.${pinHash}`);
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) diff |= expected.charCodeAt(i) ^ (match[3]?.charCodeAt(i) ?? 0);
  return diff === 0;
}
