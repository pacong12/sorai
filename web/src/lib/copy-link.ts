import { toast } from "sonner"
import { m } from "@/lib/i18n"

export const copyLink = (value: string): Promise<void> => copyText(value, m.copied)

export async function copyText(value: string, done: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(done)
  } catch {
    // Without clipboard permission the text is shown so it can be copied by hand.
    toast.message(value)
  }
}
