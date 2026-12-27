import { Hono } from "hono";
import { TRAFFIC_PERIODS } from "../../domain/traffic";
import type { AppEnv } from "../../env";
import { apiError } from "../../lib/http";
import { loadTraffic } from "./traffic.repository";

/** T-105: totals only, so every admin may see them. */
export const trafficRoutes = new Hono<AppEnv>();

trafficRoutes.get("/", async (c) => {
  const days = TRAFFIC_PERIODS.find((period) => String(period) === (c.req.query("days") ?? "30"));
  return days ? c.json(await loadTraffic(c.get("db"), days, c.get("now")())) : apiError(c, "invalid_input");
});
