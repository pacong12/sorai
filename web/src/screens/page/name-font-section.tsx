import { useState } from "react"
import { NAME_FONT_CODES, NAME_FONTS } from "@domain/name-fonts"
import { Button } from "@/components/ui/button"
import { Item, ItemContent } from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { m } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { useStepSave } from "@/lib/use-step-save"
import { Section, usePage } from "./page-kit"

const SAMPLE = "Anna & David"

/** T-080: the letters of the names and headings, shown with the owner's own title. */
export function NameFontSection() {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  const { nameFont, title, senderName } = data.page
  const [picked, setPicked] = useState(nameFont)
  const save = () => send(`${base}/name-font`, { method: "PUT", body: { nameFont: picked } })
  const inSteps = useStepSave(async () => picked === nameFont || save())
  return (
    <Section title={m.nameFont} description={m.nameFontIntro}>
      <RadioGroup value={picked} onValueChange={(next) => setPicked(NAME_FONT_CODES.find((code) => code === next) ?? picked)} aria-label={m.nameFont} className="sm:grid-cols-2 2xl:grid-cols-3">
        {NAME_FONT_CODES.map((code) => (
          <Item key={code} variant="outline" className="p-0 has-data-checked:border-primary">
            <Label className="min-h-16 min-w-0 flex-1 cursor-pointer gap-3 px-3 py-2 leading-normal">
              <RadioGroupItem value={code} aria-label={NAME_FONTS[code]} />
              <ItemContent className="min-w-0 gap-0">
                <span className="truncate text-2xl font-normal" style={{ fontFamily: `"${NAME_FONTS[code]}", serif` }}>
                  {title || senderName || SAMPLE}
                </span>
              </ItemContent>
            </Label>
          </Item>
        ))}
      </RadioGroup>
      {!inSteps && (
        <Button disabled={busy || picked === nameFont} className="self-start" onClick={() => void save()}>
          {m.save}
        </Button>
      )}
    </Section>
  )
}
