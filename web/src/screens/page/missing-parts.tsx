import { Link } from "react-router"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { m, messageText } from "@/lib/i18n"
import { type Page, usePage } from "./page-kit"

/** The step where each missing thing is filled in. */
export const STEP_OF_BLOCKER: Record<string, string> = { needs_person: "people", needs_event: "events", needs_sender: "content", needs_message: "content", needs_design: "look" }

/** Until a page goes out for the first time it lives in the steps; the tabs to manage it only exist after that. */
export const isInSteps = ({ status, publishedAt }: Pick<Page, "status" | "publishedAt">) => status === "draft" && publishedAt === null

/** Stands where the publish or pay button will be, so nobody meets a dead button without knowing why. */
export function MissingParts() {
  const { data, base } = usePage()
  return data.blockers.map((blocker) => (
    <Alert key={blocker}>
      <AlertTitle className="flex flex-wrap items-center justify-between gap-2">
        {messageText(blocker)}
        <Button size="sm" className="no-underline!" render={<Link to={isInSteps(data.page) ? `${base}/setup/${STEP_OF_BLOCKER[blocker] ?? "content"}` : `${base}/edit`} />}>
          {m.edit}
        </Button>
      </AlertTitle>
    </Alert>
  ))
}
