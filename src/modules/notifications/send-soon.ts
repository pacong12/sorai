import type { AppEnv, Bindings } from "../../env";
import { sendQueuedEmails } from "./notifications.repository";

type RequestContext = { var: Pick<AppEnv["Variables"], "db" | "mailer" | "now">; env: Bindings; readonly executionCtx: { waitUntil(promise: Promise<unknown>): void } };

/** Sends the queue after the reply has gone out. A problem here never reaches the visitor: the 15-minute cron tries again. */
export async function sendEmailsSoon(c: RequestContext): Promise<void> {
  const { db, mailer, now } = c.var;
  const sending = sendQueuedEmails(db, mailer, c.env.BASE_URL, now()).catch((error: unknown) => console.error("Queued emails could not be sent", error));
  let context: RequestContext["executionCtx"] | undefined;
  try {
    context = c.executionCtx;
  } catch {
    // Outside a Worker, as in the tests, there is nothing to hand the work to.
  }
  if (context) context.waitUntil(sending);
  else await sending;
}
