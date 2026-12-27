import { cn } from "cn"
import { isOccasion, type Occasion, type PageKind } from "@domain/occasions"
import { OccasionPicture } from "@/components/occasion-picture"
import { Item } from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { m, occasionName } from "@/lib/i18n"
import { occasionsOf } from "@/lib/occasions"

export function OccasionChoice({ kind, value, onChange, className }: { kind: PageKind; value: Occasion; className?: string; onChange: (occasion: Occasion) => void }) {
  return (
    <RadioGroup value={value} onValueChange={(next) => isOccasion(next) && onChange(next)} aria-label={m.occasion} className={cn("grid-cols-2 sm:grid-cols-3 lg:grid-cols-4", className)}>
      {occasionsOf(kind).map((occasion) => (
        <Item key={occasion} variant="outline" className="overflow-hidden p-0 has-data-checked:border-primary has-data-checked:ring-1 has-data-checked:ring-primary">
          <Label className="flex-1 cursor-pointer flex-col items-stretch justify-start gap-0 self-stretch leading-normal">
            <OccasionPicture occasion={occasion} className="w-full" />
            <span className="flex items-center gap-2 p-3">
              <RadioGroupItem value={occasion} />
              {occasionName(occasion)}
            </span>
          </Label>
        </Item>
      ))}
    </RadioGroup>
  )
}
