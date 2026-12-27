import { Link } from "react-router"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ReviewCard } from "@/components/review-card"
import { m } from "@/lib/i18n"
import { useApi } from "@/lib/use-api"
import { Section, Stats, TabState, usePage } from "./page-kit"
import { DomainSection } from "./domain-section"
import { MembersSection } from "./members-section"
import { LockSection } from "./lock-section"
import { OpeningSection } from "./opening-section"
import { recipientListSchema } from "./recipients-tab"
import { responsesSchema } from "./responses-tab"
import { QrSection } from "./qr-section"
import { ShareSection } from "./share-section"

/** How the page is doing with its guests, and who still has to get the link. */
function Reach() {
  const { data: pageData, base } = usePage()
  const list = useApi(`${base}/recipients`, recipientListSchema)
  const responses = useApi(`${base}/responses`, responsesSchema)
  if (!list.data || !responses.data) return <TabState error={list.error ?? responses.error} onRetry={async () => void (await Promise.all([list.reload(), responses.reload()]))} />
  const { recipients } = list.data
  const { summary, wishes } = responses.data
  const sent = recipients.filter(({ sentAt }) => sentAt).length
  const unsent = recipients.length - sent
  return (
    <>
      {unsent > 0 && pageData.page.status === "published" && (
        <Alert>
          <AlertTitle className="flex flex-wrap items-center justify-between gap-2">
            {m.notSentYet(unsent)}
            <Button size="sm" className="no-underline!" render={<Link to={`${base}/recipients`} />}>
              {m.recipientList}
            </Button>
          </AlertTitle>
        </Alert>
      )}
      <Stats
        items={[
          [m.sent, sent],
          [m.opened, recipients.filter(({ openedAt }) => openedAt).length],
          pageData.page.kind === "invitation" ? [m.totalAttending, summary.attendingPax] : [m.recipients, recipients.length],
          [m.wishes, wishes.length],
        ]}
      />
    </>
  )
}

/** The first screen of a page: how it stands and what to do next. */
export function OverviewTab() {
  const { data, base } = usePage()
  const { id, kind, status } = data.page
  return (
    <>
      {status === "published" && <ShareSection />}
      {status === "published" && <QrSection />}
      {status === "draft" && (
        <Section title={m.readyTitle} description={m.readyIntro}>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" render={<a href={`/dashboard/p/${id}/preview`} target="_blank" rel="noopener" />}>
              {m.preview}
            </Button>
            <Button size="sm" variant="outline" render={<Link to={`${base}/edit`} />}>
              {m.edit}
            </Button>
          </div>
        </Section>
      )}
      {kind === "card" && <OpeningSection />}
      {kind === "card" && <LockSection />}
      <Reach />
      <DomainSection />
      <MembersSection />
      {data.page.publishedAt && status !== "draft" && <ReviewCard onlyNew />}
    </>
  )
}
