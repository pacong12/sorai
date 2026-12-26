import { useState, type FormEvent } from "react"
import { z } from "zod"
import { useSessionUser } from "@/app/session"
import { CheckboxField, formValues, TextAreaField, TextField } from "@/components/form-fields"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { m } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"

const reviewSchema = z.object({ canReview: z.boolean(), review: z.object({ name: z.string(), text: z.string(), isShown: z.boolean() }).nullable() })
type Review = z.infer<typeof reviewSchema>["review"]

function ReviewForm({ review, reload }: { review: Review; reload: () => Promise<void> }) {
  const user = useSessionUser()
  const { busy, send } = useChange(reload)
  const [mayPublish, setMayPublish] = useState(false)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { name = "", text = "" } = formValues(event.currentTarget)
    if (await send("/account/review", { method: "PUT", body: { name, text, mayPublish } })) setMayPublish(false)
  }
  return (
    <form onSubmit={(event) => void submit(event)}>
      <FieldGroup>
        {review && <p role="status" className="text-sm font-medium">{review.isShown ? m.reviewShown : m.reviewWaiting}</p>}
        <TextAreaField label={m.reviewText} name="text" required minLength={20} maxLength={400} rows={4} defaultValue={review?.text ?? ""} />
        <TextField label={m.reviewName} name="name" required minLength={2} maxLength={60} defaultValue={review?.name ?? user.name} />
        <CheckboxField label={m.reviewConsent} checked={mayPublish} onCheckedChange={setMayPublish} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy || !mayPublish}>
            {m.reviewSend}
          </Button>
          {review && (
            <Button type="button" variant="outline" disabled={busy} onClick={() => void send("/account/review", { method: "DELETE", done: "ok_deleted" })}>
              {m.reviewDelete}
            </Button>
          )}
        </div>
      </FieldGroup>
    </form>
  )
}

/** T-099: only for someone who brought out a page. `onlyNew` hides it once a review was written. */
export function ReviewCard({ onlyNew = false }: { onlyNew?: boolean }) {
  const { data, reload } = useApi("/account/review", reviewSchema)
  const [hadReview, setHadReview] = useState<boolean | null>(null)
  if (data && hadReview === null) setHadReview(data.review !== null)
  if (!data || (!data.canReview && !data.review) || (onlyNew && hadReview)) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle>{m.reviewTitle}</CardTitle>
        <CardDescription>{m.reviewIntro}</CardDescription>
      </CardHeader>
      <CardContent>
        <ReviewForm key={data.review ? "written" : "new"} review={data.review} reload={reload} />
      </CardContent>
    </Card>
  )
}
