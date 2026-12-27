import { z } from "zod";
import type { DomainState } from "../../domain/custom-domain";
import type { OutsideFetch } from "../stock/pexels";

/** T-119: Cloudflare for SaaS hands out the certificate and leads the domain to our server. The token may only edit "SSL and Certificates" of our own zone. */
export type DomainEnv = { CUSTOM_DOMAIN_TOKEN?: string; CUSTOM_DOMAIN_ZONE?: string; /** Where customers point their CNAME. */ CUSTOM_DOMAIN_TARGET?: string };
export type Remote = { id: string; state: DomainState };
export type Domains = {
  target: string;
  add: (hostname: string) => Promise<Remote | null>;
  check: (id: string) => Promise<Remote | null>;
  /** True also when it was gone already. */
  remove: (id: string) => Promise<boolean>;
};

const TIMEOUT_MS = 10_000;
const answerSchema = z.object({ result: z.object({ id: z.string(), status: z.string(), ssl: z.object({ status: z.string() }).nullish() }) });
/** What does not come right by waiting. */
const PROBLEMS = ["blocked", "moved", "deleted"];

const stateOf = ({ status, ssl }: z.infer<typeof answerSchema>["result"]): DomainState => (status === "active" && ssl?.status === "active" ? "active" : PROBLEMS.includes(status) ? "problem" : "waiting");

export function domainsFromEnv({ CUSTOM_DOMAIN_TOKEN: token, CUSTOM_DOMAIN_ZONE: zone, CUSTOM_DOMAIN_TARGET: target }: DomainEnv, request: OutsideFetch): Domains | null {
  if (!token || !zone || !target) return null;
  const base = `https://api.cloudflare.com/client/v4/zones/${zone}/custom_hostnames`;
  const send = (path: string, method: string, body?: unknown) =>
    request(`${base}${path}`, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => null);
  const read = async (answer: Response | null): Promise<Remote | null> => {
    if (!answer?.ok) return null;
    const parsed = answerSchema.safeParse(await answer.json().catch(() => null));
    return parsed.success ? { id: parsed.data.result.id, state: stateOf(parsed.data.result) } : null;
  };
  return {
    target,
    add: async (hostname) => read(await send("", "POST", { hostname, ssl: { method: "http", type: "dv", settings: { min_tls_version: "1.2" } } })),
    check: async (id) => read(await send(`/${id}`, "GET")),
    remove: async (id) => {
      const answer = await send(`/${id}`, "DELETE");
      return answer !== null && (answer.ok || answer.status === 404);
    },
  };
}
