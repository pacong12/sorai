import { Hono } from "hono";
import { z } from "zod";
import { cleanHostname, recordName } from "../../domain/custom-domain";
import { apiError, apiOk, parseJson } from "../../lib/http";
import { saltedHash } from "../../lib/salted-hash";
import { isThrottled, recordAttempts, type ThrottleKey } from "../auth/auth-throttle";
import { ownerOnly, type PageEnv } from "../pages/page-access";
import { domainPaid } from "../payments/billing.repository";
import { advanceDomain, pageDomain, removeDomain, setDomain } from "./domains.repository";

const domainSchema = z.strictObject({ hostname: z.string().max(200) });

/** T-119: the owner's own domain for a page. */
export const domainRoutes = new Hono<PageEnv>();

domainRoutes.get("/domain", async (c) => {
  const domains = c.get("domains");
  if (!domains) return c.json({ isAvailable: false, domain: null });
  const db = c.get("db");
  const page = c.get("page");
  const saved = await pageDomain(db, page.id);
  const row = saved && (await advanceDomain(db, domains, page, saved));
  return c.json({ isAvailable: true, domain: row && { hostname: row.hostname, state: row.state, isPaid: await domainPaid(db, page), record: { name: recordName(row.hostname), target: domains.target } } });
});

domainRoutes.put("/domain", ownerOnly, async (c) => {
  const domains = c.get("domains");
  if (!domains) return apiError(c, "domain_unavailable");
  const body = await parseJson(c, domainSchema);
  const hostname = body && cleanHostname(body.hostname, new URL(c.env.BASE_URL).hostname);
  if (!hostname) return apiError(c, "domain_invalid");
  const db = c.get("db");
  const now = c.get("now")();
  // Every change asks Cloudflare for another certificate.
  const keys: ThrottleKey[] = [{ scope: "domain_user", keyHash: await saltedHash(c.get("user").id, c.env.IP_HASH_SALT) }];
  if (await isThrottled(db, keys, now)) return apiError(c, "domain_tries");
  await recordAttempts(db, keys, now);
  const saved = await setDomain(db, domains, c.get("page").id, hostname, now);
  return saved.ok ? apiOk(c) : apiError(c, saved.error);
});

domainRoutes.delete("/domain", ownerOnly, async (c) => {
  const domains = c.get("domains");
  if (!domains) return apiError(c, "domain_unavailable");
  const result = await removeDomain(c.get("db"), domains, c.get("page").id);
  return result === "removed" ? apiOk(c) : result === "not_found" ? c.notFound() : apiError(c, result);
});
