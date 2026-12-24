import { Button } from "@/components/ui/button"
import { copyLink } from "@/lib/copy-link"
import { m } from "@/lib/i18n"

export function CopyLinkButton({ value }: { value: string }) {
  return (
    <Button size="sm" variant="outline" onClick={() => void copyLink(value)}>
      {m.copyLink}
    </Button>
  )
}
