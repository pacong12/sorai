/** Photos are compressed already, so the files are stored as they are. */
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

const VERSION = 20;
const UTF8_NAMES = 0x0800;
/** 1 January 1980, the first day the format knows. */
const NO_DATE = 0x0021;

function record(size: number, fields: readonly (readonly [offset: number, bytes: 2 | 4, value: number])[], tail: Uint8Array = new Uint8Array()): Uint8Array {
  const out = new Uint8Array(size + tail.length);
  const view = new DataView(out.buffer);
  for (const [offset, bytes, value] of fields) {
    if (bytes === 2) view.setUint16(offset, value, true);
    else view.setUint32(offset, value, true);
  }
  out.set(tail, size);
  return out;
}

export type ZipEntry = { name: string; read: () => Promise<Uint8Array | null> };

/** Reads one file at a time, so an album of any size takes the memory of a single photo. A file that is gone is left out. */
export function zipStream(entries: readonly ZipEntry[]): ReadableStream<Uint8Array> {
  const directory: Uint8Array[] = [];
  let at = 0;
  let next = 0;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const send = (bytes: Uint8Array) => {
        controller.enqueue(bytes);
        at += bytes.length;
      };
      while (next < entries.length) {
        const entry = entries[next++];
        const bytes = await entry?.read();
        if (!entry || !bytes) continue;
        const name = new TextEncoder().encode(entry.name);
        const crc = crc32(bytes);
        directory.push(record(46, [[0, 4, 0x02014b50], [4, 2, VERSION], [6, 2, VERSION], [8, 2, UTF8_NAMES], [14, 2, NO_DATE], [16, 4, crc], [20, 4, bytes.length], [24, 4, bytes.length], [28, 2, name.length], [42, 4, at]], name));
        send(record(30, [[0, 4, 0x04034b50], [4, 2, VERSION], [6, 2, UTF8_NAMES], [12, 2, NO_DATE], [14, 4, crc], [18, 4, bytes.length], [22, 4, bytes.length], [26, 2, name.length]], name));
        send(bytes);
        return;
      }
      const start = at;
      for (const line of directory) send(line);
      send(record(22, [[0, 4, 0x06054b50], [8, 2, directory.length], [10, 2, directory.length], [12, 4, at - start], [16, 4, start]]));
      controller.close();
    },
  });
}
