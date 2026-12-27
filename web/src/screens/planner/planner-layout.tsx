import { Link, Outlet, useLocation, useParams } from "react-router"
import { daysBetween } from "@domain/planner"
import { usePageTitle } from "@/app/dashboard-layout"
import { LoadError, PageSkeleton } from "@/components/loading"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useApi } from "@/lib/use-api"
import { dayText, fill, p, type Plan, planSchema, type PlanContext, today } from "./planner-kit"

function countdown(eventOn: string): string {
  if (!eventOn) return p.noDate
  const left = daysBetween(today(), eventOn)
  return `${dayText(eventOn)}, ${left === 0 ? p.today : fill(left > 0 ? p.daysLeft : p.daysAgo, Math.abs(left))}`
}

const tabsOf = ({ isOwner, seesMoney }: Plan): [path: string, label: string][] => [
  ["", p.overview],
  ["tasks", p.checklist],
  ...(seesMoney ? [["budget", p.budget] as [string, string]] : []),
  ["vendors", p.vendors],
  ["people", isOwner ? p.people : p.settings],
  ...(isOwner ? [["settings", p.settings] as [string, string]] : []),
]

/** One plan; each tab is a link of its own. */
export function PlannerLayout() {
  const { id = "" } = useParams()
  const base = `/planners/${id}`
  const { data: plan, error, reload } = useApi(base, planSchema)
  const { pathname } = useLocation()
  usePageTitle(plan?.planner.title ?? null)
  if (!plan) return error ? <LoadError error={error} onRetry={reload} /> : <PageSkeleton />
  const home = `/planner/${id}`
  const tabs = tabsOf(plan)
  const last = pathname.replace(/\/+$/, "").slice(home.length + 1)
  const context: PlanContext = { plan, reload, base }
  return (
    <div className="flex w-full flex-col gap-6">
      <div>
        <p className="font-heading text-xl font-semibold [overflow-wrap:anywhere]">{plan.planner.title}</p>
        <p className="text-muted-foreground">{countdown(plan.planner.eventOn)}</p>
      </div>
      <Tabs value={last} className="gap-6">
        <div className="-mx-4 overflow-x-auto border-b px-4 lg:-mx-6 lg:px-6">
          <TabsList variant="line" aria-label={plan.planner.title} className="group-data-horizontal/tabs:h-11">
            {tabs.map(([path, label]) => (
              <TabsTrigger key={path} value={path} nativeButton={false} render={<Link to={path ? `${home}/${path}` : home} />} className="px-3 after:bg-primary group-data-horizontal/tabs:after:bottom-[-3px]">
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value={last} className="flex flex-col gap-6 text-base">
          <Outlet context={context} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
