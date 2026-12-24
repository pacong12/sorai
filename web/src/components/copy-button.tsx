import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { m } from "@/lib/i18n"

export function CopyLinkButton({ value }: { value: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(m.copied)
    } catch {
      // Without clipboard permission the link is shown so it can be copied by hand.
      toast.message(value)
    }
  }
  return (
    <Button size="sm" variant="outline" onClick={() => void copy()}>
      {m.copyLink}
    </Button>
  )
}
