import { VIDEO_MIME } from "../../domain/video";
import { presign, type S3Keys } from "../../lib/s3-sign";

/** Set together: the private R2 bucket for videos, and a key that opens only that bucket. */
export type VideoEnv = { VIDEO_R2_ACCESS_KEY_ID?: string; VIDEO_R2_SECRET_ACCESS_KEY?: string; VIDEO_R2_ENDPOINT?: string; VIDEO_R2_BUCKET?: string };
export type StorageFetch = (url: string, init?: RequestInit) => Promise<Response>;

/** The signature is checked when an upload starts, so a slow connection still has all the time it needs. */
const UPLOAD_SECONDS = 30 * 60;
/** Long enough for a guest who pauses and comes back. */
const WATCH_SECONDS = 6 * 60 * 60;
const OWN_CALL_SECONDS = 60;
const TIMEOUT_MS = 20_000;
const HEAD_BYTES = 64;
const NOT_FOUND = 404;

/** Videos go straight between the browser and R2, never through our own server. */
export type VideoStore = {
  uploadUrl(key: string, bytes: number, now: Date): Promise<string>;
  watchUrl(key: string, now: Date): Promise<string>;
  /** The size and first bytes of what arrived; null when nothing did. */
  inspect(key: string): Promise<{ size: number; head: Uint8Array } | null>;
  delete(key: string): Promise<void>;
};

/** For the Content-Security-Policy; empty while uploading is switched off. */
export const videoOrigin = (env: VideoEnv): string => (env.VIDEO_R2_ENDPOINT ? new URL(env.VIDEO_R2_ENDPOINT).origin : "");

export function videoStoreFromEnv(env: VideoEnv, send: StorageFetch = fetch): VideoStore | null {
  const { VIDEO_R2_ACCESS_KEY_ID: accessKeyId, VIDEO_R2_SECRET_ACCESS_KEY: secretAccessKey, VIDEO_R2_ENDPOINT: endpoint, VIDEO_R2_BUCKET: bucket } = env;
  if (!accessKeyId || !secretAccessKey || !endpoint || !bucket) return null;
  const keys: S3Keys = { accessKeyId, secretAccessKey, region: "auto" };
  const urlOf = (key: string) => `${new URL(endpoint).origin}/${bucket}/video/${key}`;
  const call = async (method: "GET" | "DELETE", key: string, headers?: Record<string, string>) =>
    send(await presign(keys, { method, url: urlOf(key), expiresIn: OWN_CALL_SECONDS, now: new Date() }), { method, ...(headers ? { headers } : {}), signal: AbortSignal.timeout(TIMEOUT_MS) });
  return {
    // The size is part of the signature, so nothing larger than announced gets in.
    uploadUrl: (key, bytes, now) => presign(keys, { method: "PUT", url: urlOf(key), headers: { "content-type": VIDEO_MIME, "content-length": String(bytes) }, expiresIn: UPLOAD_SECONDS, now }),
    watchUrl: (key, now) => presign(keys, { method: "GET", url: urlOf(key), expiresIn: WATCH_SECONDS, now }),
    async inspect(key) {
      const response = await call("GET", key, { Range: `bytes=0-${HEAD_BYTES - 1}` });
      const size = Number(/\/(\d+)$/.exec(response.headers.get("content-range") ?? "")?.[1] ?? 0);
      if (response.status !== 206) {
        await response.body?.cancel();
        if (response.status === NOT_FOUND) return null;
        throw new Error(`Video storage answered ${response.status}`);
      }
      return { size, head: new Uint8Array(await response.arrayBuffer()) };
    },
    async delete(key) {
      const response = await call("DELETE", key);
      await response.body?.cancel();
      if (!response.ok && response.status !== NOT_FOUND) throw new Error(`Video storage answered ${response.status}`);
    },
  };
}
