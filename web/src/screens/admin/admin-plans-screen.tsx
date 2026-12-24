import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { messageText } from "@/lib/messages"
import { CheckField, StaffOnly, formatRupiah, useAdminData, useCanEditCatalog } from "./admin-kit"

const planSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  kind: z.string(),
  priceIdr: z.number(),
  maxRecipients: z.number().nullable(),
  maxPhotos: z.number(),
  hasWatermark: z.boolean(),
  hasMusic: z.boolean(),
  hasCheckin: z.boolean(),
  isActive: z.boolean(),
})
type Plan = z.infer<typeof planSchema>
const listSchema = z.object({ plans: z.array(planSchema) })

const KIND_LABEL: Record<string, string> = { any: "Semua", invitation: "Undangan", card: "Kartu" }

function readPlan(form: FormData) {
  const recipients = String(form.get("maxRecipients") ?? "").trim()
  return {
    name: String(form.get("name") ?? ""),
    priceIdr: Number(form.get("priceIdr")),
    maxRecipients: recipients === "" ? null : Number(recipients),
    maxPhotos: Number(form.get("maxPhotos")),
    hasWatermark: form.has("hasWatermark"),
    hasMusic: form.has("hasMusic"),
    hasCheckin: form.has("hasCheckin"),
    isActive: form.has("isActive"),
  }
}

function PlanCard({ plan, onSaved }: { plan: Plan; onSaved: () => void }) {
  const canEdit = useCanEditCatalog()
  const [saving, setSaving] = useState(false)
  const id = (field: string) => `plan-${plan.id}-${field}`
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    const result = await api(`/admin/plans/${plan.id}`, z.object({ plan: planSchema }), { method: "PUT", body: readPlan(new FormData(event.currentTarget)) })
    setSaving(false)
    if (!result.ok) return toast.error(messageText(result.code))
    toast.success(messageText("ok_saved"))
    onSaved()
  }
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center gap-2">
        <CardTitle className="min-w-0 flex-1">{plan.name}</CardTitle>
        <Badge variant="outline">{KIND_LABEL[plan.kind] ?? plan.kind}</Badge>
        <span className="text-sm text-muted-foreground tabular-nums">{formatRupiah(plan.priceIdr)}</span>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-4">
            <Field>
              <FieldLabel htmlFor={id("name")}>Nama</FieldLabel>
              <Input id={id("name")} name="name" defaultValue={plan.name} required maxLength={60} disabled={!canEdit} />
            </Field>
            <Field>
              <FieldLabel htmlFor={id("price")}>Harga (Rp)</FieldLabel>
              <Input id={id("price")} name="priceIdr" type="number" inputMode="numeric" min={0} step={1} defaultValue={plan.priceIdr} required disabled={!canEdit} />
            </Field>
            <Field>
              <FieldLabel htmlFor={id("recipients")}>Maks. penerima</FieldLabel>
              <Input id={id("recipients")} name="maxRecipients" type="number" inputMode="numeric" min={1} placeholder="Tanpa batas" defaultValue={plan.maxRecipients ?? ""} disabled={!canEdit} />
            </Field>
            <Field>
              <FieldLabel htmlFor={id("photos")}>Maks. foto</FieldLabel>
              <Input id={id("photos")} name="maxPhotos" type="number" inputMode="numeric" min={0} max={50} defaultValue={plan.maxPhotos} required disabled={!canEdit} />
            </Field>
          </FieldGroup>
          <div className="flex flex-wrap gap-x-6">
            <CheckField name="hasWatermark" label="Watermark" defaultChecked={plan.hasWatermark} disabled={!canEdit} />
            <CheckField name="hasMusic" label="Musik" defaultChecked={plan.hasMusic} disabled={!canEdit} />
            <CheckField name="hasCheckin" label="Check-in" defaultChecked={plan.hasCheckin} disabled={!canEdit} />
            <CheckField name="isActive" label="Aktif" defaultChecked={plan.isActive} disabled={!canEdit} />
          </div>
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

function PlanList() {
  const { data, reload } = useAdminData("/admin/plans", listSchema)
  return (
    <div className="flex flex-col gap-6">
      {(data?.plans ?? []).map((plan) => (
        <PlanCard key={JSON.stringify(plan)} plan={plan} onSaved={() => void reload()} />
      ))}
    </div>
  )
}

export function AdminPlansScreen() {
  return (
    <StaffOnly>
      <PlanList />
    </StaffOnly>
  )
}
