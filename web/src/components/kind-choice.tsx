import { cn } from "cn"
import type { PageKind } from "@domain/occasions"
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { m, site } from "@/lib/i18n"

/** An invitation or a card: two products that never share a list. */
export function KindChoice({ kind, onChange, className }: { kind: PageKind; className?: string; onChange: (kind: PageKind) => void }) {
  const products = [
    ["invitation", site.kindInvitation, m.invitationHint],
    ["card", site.kindCard, m.cardHint],
  ] as const
  return (
    <RadioGroup value={kind} onValueChange={(next) => onChange(next === "card" ? "card" : "invitation")} aria-label={m.productTitle} className={cn("sm:grid-cols-2", className)}>
      {products.map(([value, name, hint]) => (
        <Item key={value} variant="outline" className="p-0 has-data-checked:border-primary">
          <Label className="flex-1 cursor-pointer items-start gap-3 px-4 py-3 leading-normal">
            <RadioGroupItem value={value} className="mt-1" />
            <ItemContent className="gap-0">
              <ItemTitle className="text-base">{name}</ItemTitle>
              <ItemDescription className="line-clamp-none text-start">{hint}</ItemDescription>
            </ItemContent>
          </Label>
        </Item>
      ))}
    </RadioGroup>
  )
}
