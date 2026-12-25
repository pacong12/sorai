import { ExternalLinkIcon } from "lucide-react"
import { Link } from "react-router"
import { CopyLinkButton } from "@/components/copy-button"
import { Button } from "@/components/ui/button"
import { m } from "@/lib/i18n"
import { Section, usePage } from "./page-kit"

/** The public link and the ways to pass it on. Only for a page guests can open. */
export function ShareSection({ withView = false }: { /** Where the header does not already link to the page. */ withView?: boolean }) {
  const { data, base } = usePage()
  return (
    <Section title={m.shareTitle} description={m.shareIntro}>
      <p className="[overflow-wrap:anywhere]">
        <bdi dir="ltr">{data.page.publicUrl}</bdi>
      </p>
      <div className="flex flex-wrap gap-2">
        <CopyLinkButton value={data.page.publicUrl} />
        {withView && (
          <Button size="sm" variant="outline" render={<a href={data.page.publicUrl} target="_blank" rel="noopener" />}>
            {m.viewPage}
            <ExternalLinkIcon />
          </Button>
        )}
        <Button size="sm" render={<Link to={`${base}/recipients`} />}>
          {m.addRecipient}
        </Button>
      </div>
    </Section>
  )
}
