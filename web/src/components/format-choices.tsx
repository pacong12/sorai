import type { PageFormat } from "@domain/page-formats"
import type { ReactNode } from "react"
import { FormatPicture } from "@/components/format-picture"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { m, site } from "@/lib/i18n"

type FormatChoicesProps = { formats: readonly PageFormat[]; value: PageFormat; onChange: (format: PageFormat) => void; /** For example a preview button. */ action?: (format: PageFormat) => ReactNode }

/** The shapes this occasion can take, each with a small drawing of how it opens. */
export function FormatChoices({ formats, value, onChange, action }: FormatChoicesProps) {
  return (
    <RadioGroup value={value} onValueChange={(next) => onChange(formats.find((format) => format === next) ?? value)} aria-label={m.format} className="sm:grid-cols-2 xl:grid-cols-3">
      {formats.map((format) => (
        <Item key={format} variant="outline" className="flex-nowrap p-0 pe-2 has-data-checked:border-primary">
          <Label className="min-h-14 min-w-0 flex-1 cursor-pointer gap-3 px-3 py-2 leading-normal">
            <RadioGroupItem value={format} />
            <ItemMedia>
              <FormatPicture format={format} className="h-14 w-12 text-muted-foreground" />
            </ItemMedia>
            <ItemContent className="min-w-0 gap-0">
              <ItemTitle>{site.formats[format]}</ItemTitle>
              <ItemDescription className="line-clamp-none text-start">{m.formatHints[format]}</ItemDescription>
            </ItemContent>
          </Label>
          {action && <ItemActions>{action(format)}</ItemActions>}
        </Item>
      ))}
    </RadioGroup>
  )
}
