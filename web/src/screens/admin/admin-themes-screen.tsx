import { PAGE_THEME_NAMES, themeSpec, type PageTheme } from "@domain/themes"
import { useState } from "react"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { ThemePicture } from "@/components/theme-picture"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useApi } from "@/lib/use-api"
import { StaffOnly, useIsSuperAdmin } from "./admin-kit"
import { emptyDraft, KIND_LABEL, NewTemplateDialog, templatesSchema, type Template } from "./template-form"

const countryNames = new Intl.DisplayNames(["id"], { type: "region" })

/** Which kinds customers can use the theme for right now. */
function Offered({ templates }: { templates: Template[] }) {
  return (["invitation", "card"] as const).map((kind) => {
    const names = templates.filter((template) => template.kind === kind && template.isActive).map((template) => template.name)
    return (
      <p key={kind} className="[overflow-wrap:anywhere]">
        {KIND_LABEL[kind]}: {names.length > 0 ? names.join(", ") : <span className="text-destructive">belum ada template aktif</span>}
      </p>
    )
  })
}

function ThemeCard({ theme, templates, onUse }: { theme: PageTheme; templates: Template[]; onUse: () => void }) {
  const canEdit = useIsSuperAdmin()
  const { label, country, depth, motion } = themeSpec(theme)
  return (
    <Card className="pt-0">
      <ThemePicture theme={theme} className="aspect-4/3 w-full rounded-none" />
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <h3>{label}</h3>
          <Badge variant="secondary">{depth.toUpperCase()}</Badge>
          {country && <Badge variant="outline">{countryNames.of(country)}</Badge>}
        </CardTitle>
        <CardDescription>Animasi: {motion}</CardDescription>
      </CardHeader>
      <CardContent className="mt-auto flex flex-col gap-4">
        <div>
          <Offered templates={templates} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" aria-label={`Lihat animasi ${label}`} render={<a href={`/dashboard/themes/${theme}`} target="_blank" rel="noopener" />}>
            Lihat animasi
          </Button>
          {canEdit && (
            <Button size="sm" aria-label={`Buat template dari ${label}`} onClick={onUse}>
              Buat template
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function ThemeGallery() {
  const { data, error, reload } = useApi("/admin/templates", templatesSchema)
  const [chosen, setChosen] = useState<PageTheme | null>(null)
  if (!data) return error ? <LoadError error={error} onRetry={reload} /> : <CardsSkeleton />
  const { templates } = data
  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-prose text-muted-foreground">
        Tema adalah gambar, warna, dan animasi sampul. Tema dibuat lewat kode, jadi di sini hanya bisa dilihat. Setiap tema bisa dipakai untuk semua momen selama ada template undangan dan kartunya.
      </p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-4">
        {PAGE_THEME_NAMES.map((theme) => (
          <ThemeCard key={theme} theme={theme} templates={templates.filter((template) => template.theme === theme)} onUse={() => setChosen(theme)} />
        ))}
      </div>
      {chosen && <NewTemplateDialog draft={emptyDraft(chosen, templates)} reload={reload} onClose={() => setChosen(null)} />}
    </div>
  )
}

export function AdminThemesScreen() {
  return (
    <StaffOnly>
      <ThemeGallery />
    </StaffOnly>
  )
}
