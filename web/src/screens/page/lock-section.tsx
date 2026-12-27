import type { FormEvent } from "react"
import { MAX_LOCK_ANSWER, MAX_LOCK_QUESTION } from "@domain/card-lock"
import { formValues, TextField } from "@/components/form-fields"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { FieldDescription } from "@/components/ui/field"
import { m } from "@/lib/i18n"
import { useChange } from "@/lib/use-api"
import { Section, usePage } from "./page-kit"

/** T-111: a PIN or a question that only the recipient can answer. */
export function LockSection() {
  const { data, reload, base } = usePage()
  const { busy, send } = useChange(reload)
  const { isLocked, lockQuestion } = data.page
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const { question = "", answer = "" } = formValues(form)
    await send(`${base}/lock`, { method: "PUT", body: { question, answer } })
  }
  return (
    <Section title={m.lockTitle} description={m.lockIntro}>
      <form key={`${isLocked}${lockQuestion}`} onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
        {isLocked && (
          <Alert>
            <AlertDescription>
              {m.lockedNow} {m.lockKeepHint}
            </AlertDescription>
          </Alert>
        )}
        <div className="flex flex-col gap-2">
          <TextField label={m.lockQuestion} name="question" maxLength={MAX_LOCK_QUESTION} autoComplete="off" defaultValue={lockQuestion ?? ""} />
          <FieldDescription>{m.lockQuestionHint}</FieldDescription>
        </div>
        <div className="flex flex-col gap-2">
          <TextField label={m.lockAnswer} name="answer" maxLength={MAX_LOCK_ANSWER} autoComplete="off" required={!isLocked} />
          <FieldDescription>{m.lockAnswerHint}</FieldDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}>
            {m.save}
          </Button>
          {isLocked && (
            <Button type="button" variant="outline" disabled={busy} onClick={() => void send(`${base}/lock`, { method: "DELETE" })}>
              {m.removeLock}
            </Button>
          )}
        </div>
      </form>
    </Section>
  )
}
