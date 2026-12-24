import { OCCASIONS, type PageKind } from "@domain/occasions"
import { PAGE_THEMES, PAGE_THEME_NAMES, TEMPLATE_TIERS, type PageTheme } from "@domain/themes"
import { useState } from "react"
import { z } from "zod"
import { FormDialog } from "@/components/form-dialog"
import { CheckboxField, SelectField, TextField, type Option } from "@/components/form-fields"
import { ThemePicture } from "@/components/theme-picture"
import { FieldDescription, FieldLegend, FieldSet } from "@/components/ui/field"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useChange } from "@/lib/use-api"

const templateSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  kind: z.enum(["invitation", "card"]),
  tier: z.enum(TEMPLATE_TIERS),
  theme: z.enum(PAGE_THEME_NAMES),
  isActive: z.boolean(),
  sortOrder: z.number(),
  occasions: z.array(z.string()),
  pages: z.number(),
})
export type Template = z.infer<typeof templateSchema>
export const templatesSchema = z.object({ templates: z.array(templateSchema) })

export const KIND_LABEL: Record<PageKind, string> = { invitation: "Undangan", card: "Kartu" }
export const TIER_LABEL: Record<Template["tier"], string> = { free: "Gratis", premium: "Premium" }

const KIND_OPTIONS: Option[] = Object.entries(KIND_LABEL)
const TIER_OPTIONS: Option[] = Object.entries(TIER_LABEL)

/** What a new template starts from: nothing but a theme, or a copy of another template. */
export type TemplateDraft = Omit<Template, "id" | "code" | "pages">

const LAST_ORDER = 999
export const emptyDraft = (theme: PageTheme, templates: readonly Template[]): TemplateDraft => ({
  name: "",
  // The kind this theme is still missing.
  kind: templates.some((template) => template.theme === theme && template.kind === "invitation") ? "card" : "invitation",
  tier: "free",
  theme,
  isActive: true,
  sortOrder: Math.min(LAST_ORDER, Math.max(0, ...templates.map((template) => template.sortOrder)) + 1),
  occasions: [],
})

const readTemplate = (form: FormData) => ({
  name: String(form.get("name") ?? ""),
  tier: String(form.get("tier") ?? ""),
  theme: String(form.get("theme") ?? ""),
  sortOrder: Number(form.get("sortOrder")),
  isActive: form.has("isActive"),
  occasions: form.getAll("occasions").map(String),
})

function ThemeField({ theme, disabled }: { theme: PageTheme; disabled: boolean }) {
  return (
    <FieldSet className="gap-2">
      <FieldLegend variant="label">Tema</FieldLegend>
      <RadioGroup name="theme" defaultValue={theme} disabled={disabled} aria-label="Tema" className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
        {PAGE_THEME_NAMES.map((name) => (
          <Label key={name} className="cursor-pointer flex-col items-stretch gap-1.5 rounded-lg border p-1.5 leading-normal has-data-checked:border-primary has-data-checked:ring-1 has-data-checked:ring-primary has-data-disabled:cursor-default">
            <ThemePicture theme={name} className="aspect-4/3 w-full" />
            <span className="flex items-start gap-1.5">
              <RadioGroupItem value={name} className="mt-0.5" />
              {PAGE_THEMES[name].label}
            </span>
          </Label>
        ))}
      </RadioGroup>
    </FieldSet>
  )
}

const occasionsOf = (kind: PageKind) => Object.entries(OCCASIONS).filter(([, spec]) => spec.kind === kind)

function TemplateFields({ value, fixedKind, disabled = false }: { value: TemplateDraft; fixedKind: boolean; disabled?: boolean }) {
  const [kind, setKind] = useState<PageKind>(value.kind)
  return (
    <>
      <TextField label="Nama" name="name" defaultValue={value.name} required maxLength={60} disabled={disabled} />
      {!fixedKind && <SelectField label="Jenis" name="kind" options={KIND_OPTIONS} value={kind} onChange={(event) => setKind(event.target.value === "card" ? "card" : "invitation")} />}
      <ThemeField theme={value.theme} disabled={disabled} />
      <FieldSet className="gap-0">
        <FieldLegend variant="label">Paling cocok untuk</FieldLegend>
        <FieldDescription>Template ini bisa dipakai untuk semua momen sejenis. Di momen yang dicentang, ia tampil lebih dulu.</FieldDescription>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-x-4">
          {occasionsOf(kind).map(([occasion, spec]) => (
            <CheckboxField key={occasion} label={spec.label} name="occasions" value={occasion} defaultChecked={value.occasions.includes(occasion)} disabled={disabled} />
          ))}
        </div>
      </FieldSet>
      <SelectField label="Tingkat" name="tier" options={TIER_OPTIONS} defaultValue={value.tier} disabled={disabled} />
      <TextField label="Urutan (angka kecil tampil lebih dulu)" name="sortOrder" type="number" inputMode="numeric" min={0} max={LAST_ORDER} defaultValue={value.sortOrder} required disabled={disabled} />
      <CheckboxField name="isActive" label="Aktif, bisa dipilih pelanggan" defaultChecked={value.isActive} disabled={disabled} />
    </>
  )
}

type DialogProps = { reload: () => Promise<void>; onClose: () => void }

export function NewTemplateDialog({ draft, reload, onClose }: DialogProps & { draft: TemplateDraft }) {
  const { send } = useChange(reload)
  const save = (element: HTMLFormElement) => {
    const form = new FormData(element)
    return send("/admin/templates", { body: { ...readTemplate(form), kind: form.get("kind") }, done: "ok_template_added" })
  }
  return (
    <FormDialog title="Tambah template" description="Pilih tema, lalu tentukan nama, jenis, dan tingkat paketnya." submitLabel="Tambah" onSave={save} onClose={onClose}>
      <TemplateFields value={draft} fixedKind={false} />
    </FormDialog>
  )
}

export function EditTemplateDialog({ template, canEdit, reload, onClose }: DialogProps & { template: Template; canEdit: boolean }) {
  const { send } = useChange(reload)
  const save = (form: HTMLFormElement) => send(`/admin/templates/${template.id}`, { method: "PUT", body: readTemplate(new FormData(form)) })
  const inUse = template.pages > 0 ? ` Perubahan tema langsung terlihat di ${template.pages} halaman yang memakainya.` : ""
  return (
    <FormDialog
      title={template.name}
      description={canEdit ? `${KIND_LABEL[template.kind]}, kode ${template.code}.${inUse}` : "Hanya super admin yang bisa mengubah template."}
      submitLabel="Simpan"
      onSave={canEdit ? save : undefined}
      onClose={onClose}
    >
      <TemplateFields value={template} fixedKind disabled={!canEdit} />
    </FormDialog>
  )
}
