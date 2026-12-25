import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "../../env";
import { PayPage } from "../../views/pay";
import { resolveSiteLocale } from "../marketing/site-locale";
import { findOrderByProviderRef } from "./payments.repository";

export const PAY_PATH = "/pay";
const PADDLE_HOSTS = "https://*.paddle.com";

/** The one page where another company's script runs: Paddle's checkout opens inside it. Nothing of ours but the way back is on it. */
export const payHeaders = secureHeaders({
  contentSecurityPolicy: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", PADDLE_HOSTS],
    styleSrc: ["'self'", "'unsafe-inline'", PADDLE_HOSTS],
    imgSrc: ["'self'", "data:", PADDLE_HOSTS],
    connectSrc: ["'self'", PADDLE_HOSTS],
    frameSrc: [PADDLE_HOSTS],
    formAction: ["'self'"],
    frameAncestors: ["'none'"],
    baseUri: ["'none'"],
  },
  crossOriginOpenerPolicy: "same-origin-allow-popups",
  referrerPolicy: "strict-origin-when-cross-origin",
});

/** Paddle sends the buyer here with ?_ptxn=<transaction>; Paddle.js reads it from the address and opens the checkout. */
export const payRoutes = new Hono<AppEnv>();

payRoutes.get(PAY_PATH, async (c) => {
  const paddle = c.get("paddle");
  const transactionId = c.req.query("_ptxn");
  const order = paddle && transactionId ? await findOrderByProviderRef(c.get("db"), "paddle", transactionId) : undefined;
  if (!paddle || !order) return c.notFound();
  const backUrl = new URL(order.pageId === null ? "/app" : `/app/pages/${order.pageId}/checkout`, c.env.BASE_URL).toString();
  return c.html(<PayPage clientToken={paddle.clientToken} isSandbox={paddle.isSandbox} backUrl={backUrl} locale={resolveSiteLocale(c)} />);
});
