const IV_BYTES = 12;
const KEY_BYTES = 32;

/** `secret` is 32 random bytes in base64, as `openssl rand -base64 32` makes them. */
function importKey(secret: string): Promise<CryptoKey> {
  const raw = Buffer.from(secret, "base64");
  if (raw.length !== KEY_BYTES) throw new Error("BACKUP_KEY must be 32 bytes in base64");
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

/** AES-256-GCM over the gzipped bytes; the random start of the message stands in front. */
export async function seal(bytes: Uint8Array<ArrayBuffer>, secret: string): Promise<Uint8Array<ArrayBuffer>> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const sealed = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await importKey(secret), Bun.gzipSync(bytes));
  const out = new Uint8Array(IV_BYTES + sealed.byteLength);
  out.set(iv);
  out.set(new Uint8Array(sealed), IV_BYTES);
  return out;
}

/** Throws when the key is wrong or a single byte was changed. */
export async function open(sealed: Uint8Array<ArrayBuffer>, secret: string): Promise<Uint8Array<ArrayBuffer>> {
  const opened = await crypto.subtle.decrypt({ name: "AES-GCM", iv: sealed.subarray(0, IV_BYTES) }, await importKey(secret), sealed.subarray(IV_BYTES));
  return Bun.gunzipSync(new Uint8Array(opened));
}
