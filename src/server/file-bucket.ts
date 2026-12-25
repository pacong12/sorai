import { mkdir, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";

/** Keys are made by the app ("media/<uuid>", "music/<uuid>"); anything else must never become a path. */
const KEY = /^[a-z]+\/[0-9a-f-]{36}$/;

/** The part of R2 this app uses, on a folder. The database knows each file's type. */
export function fileBucket(folder: string): R2Bucket {
  const pathOf = (key: string) => {
    if (!KEY.test(key)) throw new Error("Unexpected storage key");
    return join(folder, key);
  };
  const bucket = {
    async put(key: string, bytes: ArrayBuffer | Uint8Array) {
      const path = pathOf(key);
      await mkdir(dirname(path), { recursive: true });
      // Written beside it and then renamed, so a crash never leaves half a photo under its real name.
      const partial = `${path}.${crypto.randomUUID()}.part`;
      await Bun.write(partial, bytes);
      await rename(partial, path);
    },
    async get(key: string) {
      const file = Bun.file(pathOf(key));
      return (await file.exists()) ? { arrayBuffer: () => file.arrayBuffer() } : null;
    },
    async delete(keys: string | string[]) {
      await Promise.all([keys].flat().map((key) => rm(pathOf(key), { force: true })));
    },
  };
  return bucket as unknown as R2Bucket;
}
