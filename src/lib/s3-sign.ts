const encoder = new TextEncoder();
const hex = (bytes: ArrayBuffer): string => Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
/** Stricter than encodeURIComponent, as the signature asks. */
const encode = (value: string): string => encodeURIComponent(value).replace(/[!'()*]/g, (letter) => `%${letter.charCodeAt(0).toString(16).toUpperCase()}`);

async function hmac(key: Uint8Array<ArrayBuffer>, message: string): Promise<Uint8Array<ArrayBuffer>> {
  const imported = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", imported, encoder.encode(message)));
}

export type S3Keys = { accessKeyId: string; secretAccessKey: string; region: string };
type Request = { method: "GET" | "PUT" | "DELETE"; url: string; /** Sent exactly like this, or the storage refuses. */ headers?: Record<string, string>; expiresIn: number; now: Date };

/** An address that allows this one request for a while (AWS Signature Version 4, in the query). */
export async function presign({ accessKeyId, secretAccessKey, region }: S3Keys, { method, url, headers = {}, expiresIn, now }: Request): Promise<string> {
  const { host, origin, pathname } = new URL(url);
  const time = `${now.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;
  const day = time.slice(0, 8);
  const scope = `${day}/${region}/s3/aws4_request`;
  const signed = Object.entries({ ...headers, host }).map(([name, value]) => [name.toLowerCase(), value.trim()] as const).sort(([a], [b]) => (a < b ? -1 : 1));
  const names = signed.map(([name]) => name).join(";");
  const query = Object.entries({
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${accessKeyId}/${scope}`,
    "X-Amz-Date": time,
    "X-Amz-Expires": String(expiresIn),
    "X-Amz-SignedHeaders": names,
  }).map(([name, value]) => `${name}=${encode(value)}`).join("&");
  const request = [method, pathname, query, ...signed.map(([name, value]) => `${name}:${value}`), "", names, "UNSIGNED-PAYLOAD"].join("\n");
  const text = ["AWS4-HMAC-SHA256", time, scope, hex(await crypto.subtle.digest("SHA-256", encoder.encode(request)))].join("\n");
  let key = encoder.encode(`AWS4${secretAccessKey}`) as Uint8Array<ArrayBuffer>;
  for (const part of [day, region, "s3", "aws4_request"]) key = await hmac(key, part);
  return `${origin}${pathname}?${query}&X-Amz-Signature=${hex((await hmac(key, text)).buffer)}`;
}
