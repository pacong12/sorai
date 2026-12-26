import { useRef, type FormEvent } from "react"
import { youtubeLink } from "@domain/youtube"
import { formValues, TextField } from "@/components/form-fields"
import { Button } from "@/components/ui/button"
import { m } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { useStepForm } from "@/lib/use-step-save"
import { Section, usePage } from "./page-kit"

/** T-075: a video the owner has on YouTube. An empty link takes it off the page. */
export function VideoSection() {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  const form = useRef<HTMLFormElement>(null)
  const save = (element: HTMLFormElement) => send(`${base}/video`, { method: "PUT", body: { link: formValues(element).link ?? "" } })
  const inSteps = useStepForm(form, save)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void save(event.currentTarget)
  }
  const { youtubeId } = data.page
  return (
    <Section title={m.video} description={m.videoIntro}>
      <form ref={form} onSubmit={submit} className="flex flex-col gap-4">
        <TextField label={m.youtubeLink} name="link" inputMode="url" maxLength={300} dir="ltr" placeholder="https://youtu.be/…" defaultValue={youtubeId ? youtubeLink(youtubeId) : ""} />
        {!inSteps && (
          <Button type="submit" disabled={busy} className="self-start">
            {m.save}
          </Button>
        )}
      </form>
    </Section>
  )
}
