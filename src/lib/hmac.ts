async function hmac(secret: Uint8Array<ArrayBuffer>, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
}

export const hmacHex = async (secret: string, message: string): Promise<string> => Array.from(await hmac(new TextEncoder().encode(secret), message), (b) => b.toString(16).padStart(2, "0")).join("");

export const hmacBase64 = async (secret: Uint8Array<ArrayBuffer>, message: string): Promise<string> => btoa(String.fromCharCode(...(await hmac(secret, message))));

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
