import { constantTimeEqual, hmacHex } from "../src/lib/hmac";

type Env = {
  BACKUPS: R2Bucket;
  /** On the server: may add, nothing else. */
  WRITE_TOKEN: string;
  /** Only with the owner: may list and read. */
  READ_TOKEN: string;
};

const KEY = /^(db|files)\/[\w-][\w.-]*(\/[\w-][\w.-]*)*$/;
const text = (body: string, status: number) => new Response(body, { status });

/** Compares digests, so neither the content nor the length of the real token shows in the timing. */
async function holds(request: Request, token: string | undefined): Promise<boolean> {
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token || !given) return false;
  return constantTimeEqual(await hmacHex(token, given), await hmacHex(token, token));
}

/** Takes encrypted backups and never replaces or deletes one: whoever breaks into the server cannot touch what is already here. Old copies go by the lifecycle rules of the bucket. */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname, searchParams } = new URL(request.url);
    const key = decodeURIComponent(pathname.slice(1));
    if (request.method === "PUT") {
      if (!(await holds(request, env.WRITE_TOKEN))) return text("forbidden", 403);
      if (!KEY.test(key) || !request.body) return text("bad request", 400);
      const saved = await env.BACKUPS.put(key, request.body, { onlyIf: { etagDoesNotMatch: "*" } });
      return saved ? text("saved", 201) : text("exists", 409);
    }
    if (request.method !== "GET") return text("not allowed", 405);
    if (!(await holds(request, env.READ_TOKEN))) return text("forbidden", 403);
    if (key === "") {
      const cursor = searchParams.get("cursor");
      const found = await env.BACKUPS.list({ prefix: searchParams.get("prefix") ?? "", ...(cursor ? { cursor } : {}) });
      return Response.json({ keys: found.objects.map((object) => object.key), cursor: found.truncated ? found.cursor : null });
    }
    const object = KEY.test(key) ? await env.BACKUPS.get(key) : null;
    return object ? new Response(object.body) : text("not found", 404);
  },
};
