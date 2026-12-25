import { readFileSync } from "node:fs";
import { join, normalize, sep } from "node:path";

type Rule = { matches: (path: string) => boolean; headers: [string, string][] };

/** public/_headers stays the one place for cache rules, on Cloudflare and here: a path line, then indented headers. */
function parseHeaderRules(text: string): Rule[] {
  const rules: Rule[] = [];
  for (const line of text.split("\n")) {
    if (line.trim() === "" || line.startsWith("#")) continue;
    if (/^\s/.test(line)) {
      const colon = line.indexOf(":");
      rules.at(-1)?.headers.push([line.slice(0, colon).trim(), line.slice(colon + 1).trim()]);
    } else {
      const [before = "", after] = line.trim().split("*");
      rules.push({ matches: (path) => (after === undefined ? path === before : path.startsWith(before) && path.endsWith(after)), headers: [] });
    }
  }
  return rules;
}

/** Answers from the public folder; a missing file is a 404, which lets the app try the path itself. */
export function staticFiles(folder: string): { fetch: (input: Request | URL | string) => Promise<Response> } {
  const rules = parseHeaderRules(readFileSync(join(folder, "_headers"), "utf8"));
  const missing = () => new Response("Not found", { status: 404 });
  return {
    async fetch(input) {
      const request = input instanceof Request ? input : new Request(input);
      let path: string;
      try {
        path = decodeURIComponent(new URL(request.url).pathname);
      } catch {
        return missing();
      }
      const file = normalize(join(folder, path.endsWith("/") ? `${path}index.html` : path));
      const isHidden = path.split("/").some((part) => part.startsWith(".") || part === "_headers");
      if (!file.startsWith(folder + sep) || path.includes("\0") || isHidden) return missing();
      const body = Bun.file(file);
      if (!(await body.exists())) return missing();
      const headers = new Headers({ "Content-Type": body.type, "Cache-Control": "public, max-age=0, must-revalidate", "X-Content-Type-Options": "nosniff", ETag: `W/"${body.size.toString(36)}-${body.lastModified.toString(36)}"` });
      for (const rule of rules) if (rule.matches(path)) for (const [name, value] of rule.headers) headers.set(name, value);
      if (request.headers.get("if-none-match") === headers.get("ETag")) return new Response(null, { status: 304, headers });
      return new Response(request.method === "HEAD" ? null : body, { headers });
    },
  };
}
