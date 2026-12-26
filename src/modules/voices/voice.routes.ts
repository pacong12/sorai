import { Hono } from "hono";
import { z } from "zod";
import { apiError, apiOk, parseForm } from "../../lib/http";
import type { PageEnv } from "../pages/page-access";
import { MAX_VOICE_BODY, setSenderVoice, storeVoice, voiceObjectKey } from "./voices.repository";

const uploadSchema = z.object({ file: z.instanceof(File) });

export const voiceRoutes = new Hono<PageEnv>();

/** T-093: the sender of a card says it out loud. One recording per card. */
voiceRoutes.post("/voice", async (c) => {
  const page = c.get("page");
  if (page.kind !== "card") return c.notFound();
  if (Number(c.req.header("content-length") ?? 0) > MAX_VOICE_BODY) return apiError(c, "voice_too_large");
  const form = await parseForm(c, uploadSchema);
  if (!form) return apiError(c, "invalid_input");
  const stored = await storeVoice(c.env.MEDIA, form.file);
  if (!stored.ok) return apiError(c, stored.error);
  try {
    const old = await setSenderVoice(c.get("db"), page.id, stored.value, c.get("now")());
    if (old) await c.env.MEDIA.delete(voiceObjectKey(old));
  } catch (error) {
    await c.env.MEDIA.delete(voiceObjectKey(stored.value.storageKey));
    throw error;
  }
  return apiOk(c);
});

voiceRoutes.delete("/voice", async (c) => {
  const old = await setSenderVoice(c.get("db"), c.get("page").id, null, c.get("now")());
  if (!old) return c.notFound();
  await c.env.MEDIA.delete(voiceObjectKey(old));
  return apiOk(c);
});
