import { themePrice } from "@domain/billing"
import { Link, useSearchParams } from "react-router"
import { isOccasion, OCCASIONS, type Occasion } from "@domain/occasions"
import type { PageFormat } from "@domain/page-formats"
import { DemoDialog } from "@/components/demo-dialog"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { ThemePicture } from "@/components/theme-picture"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatPrice, m, occasionName, site } from "@/lib/i18n"
import { occasionsOf } from "@/lib/occasions"
import { templatesSchema } from "@/lib/templates"
import { useApi } from "@/lib/use-api"

const newPageLink = (occasion: Occasion, templateId: number, format?: PageFormat) => `/pages/new?${new URLSearchParams({ occasion, template: String(templateId), ...(format ? { format } : {}) })}`

function TemplateGrid({ occasion }: { occasion: Occasion }) {
  const { data, error, reload } = useApi(`/templates/${occasion}`, templatesSchema)
  if (!data) return error ? <LoadError error={error} onRetry={reload} /> : <CardsSkeleton />
  const { templates, prices } = data
  const base = prices[OCCASIONS[occasion].kind]
  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6">
      {templates.map((template) => {
        const price = base + themePrice(template, prices)
        return (
          <li key={template.id} className="flex min-w-0">
            <Card className="w-full gap-3 pt-0">
              <ThemePicture theme={template.theme} occasion={occasion} className="aspect-4/5 w-full rounded-none" />
              <CardHeader>
                <CardTitle>{template.name}</CardTitle>
                <CardDescription className="tabular-nums">{price === 0 ? site.free : site.priceFrom(formatPrice(price, prices.currency))}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto flex flex-col gap-2">
                <DemoDialog occasion={occasion} template={template} action={(format) => <Button render={<Link to={newPageLink(occasion, template.id, format)} />}>{site.useTemplate}</Button>} />
                <Button size="sm" className="h-auto min-h-7 whitespace-normal" render={<Link to={newPageLink(occasion, template.id)} aria-label={`${site.useTemplate}: ${template.name}`} />}>
                  {site.useTemplate}
                </Button>
              </CardContent>
            </Card>
          </li>
        )
      })}
    </ul>
  )
}

/** Every template with a demo, one occasion at a time; invitations and greeting cards stay apart. */
export function CatalogScreen() {
  const [params, setParams] = useSearchParams()
  const asked = params.get("occasion") ?? ""
  const occasion: Occasion = isOccasion(asked) ? asked : "wedding"
  const { kind } = OCCASIONS[occasion]
  const open = (next: string | undefined) => next && setParams({ occasion: next }, { replace: true })
  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{site.catalogTitle}</h2>
        <p className="text-muted-foreground">{site.catalogIntro}</p>
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <Tabs value={kind} onValueChange={(next) => open(occasionsOf(next === "card" ? "card" : "invitation")[0])}>
          <TabsList>
            <TabsTrigger value="invitation" className="px-3">{site.kindInvitation}</TabsTrigger>
            <TabsTrigger value="card" className="px-3">{site.kindCard}</TabsTrigger>
          </TabsList>
        </Tabs>
        <ToggleGroup variant="outline" aria-label={m.occasion} value={[occasion]} onValueChange={(next) => open(next[0])} className="flex-wrap">
          {occasionsOf(kind).map((value) => (
            <ToggleGroupItem key={value} value={value}>
              {occasionName(value)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <TemplateGrid key={occasion} occasion={occasion} />
    </div>
  )
}
