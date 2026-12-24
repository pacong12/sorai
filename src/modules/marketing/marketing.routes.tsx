import { Hono } from "hono";
import type { AppEnv } from "../../env";
import { LandingPage } from "../../views/marketing/landing";
import { PricingPage } from "../../views/marketing/pricing";
import { listActivePlans } from "../payments/payments.repository";

export const marketingRoutes = new Hono<AppEnv>();

marketingRoutes.get("/", async (c) => c.html(<LandingPage plans={await listActivePlans(c.get("db"))} />));
marketingRoutes.get("/harga", async (c) => c.html(<PricingPage plans={await listActivePlans(c.get("db"))} />));
