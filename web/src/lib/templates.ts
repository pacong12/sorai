import { z } from "zod"
import { PAGE_THEME_NAMES, TEMPLATE_TIERS } from "@domain/themes"
import { pricesSchema } from "@/screens/page/page-kit"

/** Answer of /templates/:occasion, the templates that suit the occasion best first. */
export const templatesSchema = z.object({ templates: z.array(z.object({ id: z.number(), name: z.string(), tier: z.enum(TEMPLATE_TIERS), theme: z.enum(PAGE_THEME_NAMES) })), prices: pricesSchema })
