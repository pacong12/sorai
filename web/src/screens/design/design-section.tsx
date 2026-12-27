import { PenToolIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Link } from "react-router"
import { type DesignTexts, loadDesignTexts } from "@i18n/design-texts"
import { Button } from "@/components/ui/button"
import { locale } from "@/lib/i18n"
import { Section, usePage } from "../page/page-kit"

/** The way into the editor, where other cards choose a template. */
export function DesignSection() {
  const { base } = usePage()
  const [texts, setTexts] = useState<DesignTexts | null>(null)
  useEffect(() => void loadDesignTexts(locale).then(setTexts), [])
  if (!texts) return null
  return (
    <Section title={texts.title} description={texts.intro}>
      <Button size="lg" className="self-start" render={<Link to={`${base}/design`} />}>
        <PenToolIcon data-icon="inline-start" />
        {texts.openEditor}
      </Button>
    </Section>
  )
}
