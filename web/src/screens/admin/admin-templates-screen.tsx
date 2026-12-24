import { OCCASIONS, type PageKind } from "@domain/occasions"
import { PAGE_THEMES, PAGE_THEME_NAMES } from "@domain/themes"
import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { api } from "@/lib/api"
import { messageText } from "@/lib/messages"
import { CheckField, StaffOnly, useAdminData, useCanEditCatalog } from "./admin-kit"

const TIERS = ["free", "basic", "premium"] as const
const TIER_LABEL: Record<(typeof TIERS)[number], string> = { free: "Gratis", basic: "Basic", premium: "Premium" }

const templateSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  kind: z.enum(["invitation", "card"]),
  tier: z.enum(TIERS),
  theme: z.enum(PAGE_THEME_NAMES),
  isActive: z.boolean(),
  sortOrder: z.number(),
  occasions: z.array(z.string()),
})
type Template = z.infer<typeof templateSchema>
const listSchema = z.object({ templates: z.array(templateSchema) })

const occasionsOf = (kind: PageKind) => Object.entries(OCCASIONS).filter(([, spec]) => spec.kind === kind)

function TemplateCard({ template, onSaved }: { template: Template; onSaved: () => void }) {
  const canEdit = useCanEditCatalog()
  const [saving, setSaving] = useState(false)
  const id = (field: string) => `template-${template.id}-${field}`
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSaving(true)
    const result = await api(`/admin/templates/${template.id}`, z.object({ ok: z.literal(true) }), {
      method: "PUT",
      body: {
        name: String(form.get("name") ?? ""),
        tier: String(form.get("tier") ?? "free"),
        theme: String(form.get("theme") ?? "brand"),
        sortOrder: Number(form.get("sortOrder")),
        isActive: form.has("isActive"),
        occasions: form.getAll("occasions").map(String),
      },
    })
    setSaving(false)
    if (!result.ok) return toast.error(messageText(result.code))
    toast.success(messageText("ok_saved"))
    onSaved()
  }
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center gap-2">
        <CardTitle className="min-w-0 flex-1">{template.name}</CardTitle>
        <Badge variant="outline">{template.kind === "invitation" ? "Undangan" : "Kartu"}</Badge>
        <code className="text-xs text-muted-foreground">{template.code}</code>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-4">
            <Field>
              <FieldLabel htmlFor={id("name")}>Nama</FieldLabel>
              <Input id={id("name")} name="name" defaultValue={template.name} required maxLength={60} disabled={!canEdit} />
            </Field>
            <Field>
              <FieldLabel htmlFor={id("tier")}>Tingkat</FieldLabel>
              <NativeSelect id={id("tier")} name="tier" defaultValue={template.tier} disabled={!canEdit}>
                {TIERS.map((tier) => (
                  <NativeSelectOption key={tier} value={tier}>
                    {TIER_LABEL[tier]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor={id("theme")}>Tema</FieldLabel>
              <NativeSelect id={id("theme")} name="theme" defaultValue={template.theme} disabled={!canEdit}>
                {PAGE_THEME_NAMES.map((theme) => (
                  <NativeSelectOption key={theme} value={theme}>
                    {PAGE_THEMES[theme]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor={id("sort")}>Urutan</FieldLabel>
              <Input id={id("sort")} name="sortOrder" type="number" inputMode="numeric" min={0} max={999} defaultValue={template.sortOrder} required disabled={!canEdit} />
            </Field>
          </FieldGroup>
          <FieldSet>
            <FieldLegend variant="label">Momen</FieldLegend>
            <div className="flex flex-wrap gap-x-6">
              {occasionsOf(template.kind).map(([occasion, spec]) => (
                <label key={occasion} className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" name="occasions" value={occasion} defaultChecked={template.occasions.includes(occasion)} disabled={!canEdit} className="size-4 accent-primary" />
                  {spec.label}
                </label>
              ))}
            </div>
          </FieldSet>
          <CheckField name="isActive" label="Aktif" defaultChecked={template.isActive} disabled={!canEdit} />
          {canEdit && (
            <Button type="submit" disabled={saving} className="self-start">
              Simpan
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  )
}

function TemplateList() {
  const { data, reload } = useAdminData("/admin/templates", listSchema)
  return (
    <div className="flex flex-col gap-6">
      {(data?.templates ?? []).map((template) => (
        <TemplateCard key={JSON.stringify(template)} template={template} onSaved={() => void reload()} />
      ))}
    </div>
  )
}

export function AdminTemplatesScreen() {
  return (
    <StaffOnly>
      <TemplateList />
    </StaffOnly>
  )
}
