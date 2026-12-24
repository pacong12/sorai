import { toast } from "sonner"
import { m } from "@/lib/i18n"

export async function copyLink(value: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(m.copied)
  } catch {
    // Without clipboard permission the link is shown so it can be copied by hand.
    toast.message(value)
  }
}
