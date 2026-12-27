async function hmac(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
  return Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * A signed cookie that says its holder gave the right PIN or answer for one page. It is bound to the
 * hash of that PIN, so changing or clearing the PIN makes every pass useless.
 */
export async function issuePass(secret: string, pageId: number, pinHash: string, nowIso: string, hours: number): Promise<{ value: string; maxAge: number }> {
  const maxAge = hours * 3600;
  const payload = `${pageId}.${Math.floor(Date.parse(nowIso) / 1000) + maxAge}`;
  return { value: `${payload}.${await hmac(secret, `${payload}.${pinHash}`)}`, maxAge };
}

export async function passValid(secret: string, pageId: number, pinHash: string | null, value: string | undefined, nowIso: string): Promise<boolean> {
  if (!pinHash || !value) return false;
  const match = /^(\d{1,12})\.(\d{1,12})\.([0-9a-f]{64})$/.exec(value);
  if (!match || Number(match[1]) !== pageId || Number(match[2]) * 1000 <= Date.parse(nowIso)) return false;
  const expected = await hmac(secret, `${match[1]}.${match[2]}.${pinHash}`);
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) diff |= expected.charCodeAt(i) ^ (match[3]?.charCodeAt(i) ?? 0);
  return diff === 0;
}
