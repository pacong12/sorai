import { ExternalLinkIcon } from "lucide-react"
import { CopyLinkButton } from "@/components/copy-button"
import { Button } from "@/components/ui/button"
import { m } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { Hint, Section, usePage } from "./page-kit"

/** T-094: a link where friends or colleagues write on the card. What they wrote is in the Responses tab. */
export function SigningSection() {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  const { signUrl } = data.page
  const change = (on: boolean) => void send(`${base}/signing`, { method: "PUT", body: { on } })
  return (
    <Section title={m.notesTitle} description={m.notesIntro}>
      {signUrl ? (
        <>
          <Hint>{m.signLinkHint}</Hint>
          <div className="flex flex-wrap items-center gap-2">
            <CopyLinkButton value={signUrl} />
            <Button size="sm" variant="outline" render={<a href={signUrl} target="_blank" rel="noopener" />}>
              {m.preview}
              <ExternalLinkIcon />
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => change(false)}>
              {m.closeSigning}
            </Button>
          </div>
        </>
      ) : (
        <Button variant="outline" className="self-start" disabled={busy} onClick={() => change(true)}>
          {m.openSigning}
        </Button>
      )}
    </Section>
  )
}
