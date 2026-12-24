import { PAGE_THEMES, TEMPLATE_TIERS } from "@domain/themes"
import { CopyPlusIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"
import { deletion, useConfirm } from "@/components/confirm"
import { ListCard, RowMenu, type Column } from "@/components/data-list"
import { ThemePicture } from "@/components/theme-picture"
import { Button } from "@/components/ui/button"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { TableCell, TableRow } from "@/components/ui/table"
import { useApi, useChange } from "@/lib/use-api"
import { useList } from "@/lib/use-list"
import { ACTIVE_FILTER, ActiveBadge, CatalogButton, EmptyList, StaffOnly, isActiveAs, useIsSuperAdmin } from "./admin-kit"
import { EditTemplateDialog, emptyDraft, KIND_LABEL, NewTemplateDialog, templatesSchema, TIER_LABEL, type Template, type TemplateDraft } from "./template-form"

const COLUMNS: Column[] = [
  { label: "Template", by: "name" },
  { label: "Jenis", by: "kind", className: "hidden md:table-cell" },
  { label: "Tingkat", by: "tier", className: "hidden sm:table-cell" },
  { label: "Dipakai", by: "pages", className: "hidden lg:table-cell" },
  { label: "Urutan", by: "order", className: "hidden lg:table-cell" },
  { label: "Status", className: "hidden sm:table-cell" },
  { label: "Aksi", className: "text-end" },
]
const SORTS = {
  name: (template: Template) => template.name,
  kind: (template: Template) => KIND_LABEL[template.kind],
  tier: (template: Template) => TEMPLATE_TIERS.indexOf(template.tier),
  pages: (template: Template) => template.pages,
  order: (template: Template) => template.sortOrder,
}

type Open = { edit: Template } | { draft: TemplateDraft }
type RowActionsProps = { template: Template; reload: () => Promise<void>; onOpen: (open: Open) => void }

function RowActions({ template, reload, onOpen }: RowActionsProps) {
  const canEdit = useIsSuperAdmin()
  const confirm = useConfirm()
  const { send } = useChange(reload)
  if (!canEdit) return <CatalogButton name={template.name} onClick={() => onOpen({ edit: template })} />
  const remove = () => confirm(deletion(`template ${template.name}`, () => send(`/admin/templates/${template.id}`, { method: "DELETE", done: "ok_deleted" })))
  return (
    <RowMenu name={template.name}>
      <DropdownMenuItem onClick={() => onOpen({ edit: template })}>
        <PencilIcon />
        Ubah
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => onOpen({ draft: { ...template, name: `${template.name} 2`.slice(-60) } })}>
        <CopyPlusIcon />
        Duplikat
      </DropdownMenuItem>
      <DropdownMenuItem variant="destructive" onClick={remove}>
        <Trash2Icon />
        Hapus
      </DropdownMenuItem>
    </RowMenu>
  )
}

function TemplatesTable() {
  const canEdit = useIsSuperAdmin()
  const { data, error, reload } = useApi("/admin/templates", templatesSchema)
  const [open, setOpen] = useState<Open | null>(null)
  const templates = data?.templates ?? []
  const list = useList(templates, {
    match: (template, query) => `${template.name} ${template.code} ${PAGE_THEMES[template.theme].label} ${KIND_LABEL[template.kind]}`.toLowerCase().includes(query),
    filter: isActiveAs,
    sorts: SORTS,
  })
  const dialog = { reload, onClose: () => setOpen(null) }
  return (
    <>
      <ListCard
        title="Template"
        description="Yang dipilih pelanggan: satu tema dengan nama dan tingkat paketnya, untuk semua momen sejenis."
        action={canEdit && data && <Button onClick={() => setOpen({ draft: { ...emptyDraft("roses", templates), kind: "invitation" } })}>Tambah template</Button>}
        list={list}
        searchLabel="Cari nama, kode, atau tema"
        filter={ACTIVE_FILTER}
        columns={COLUMNS}
        data={data}
        error={error}
        onRetry={reload}
        empty={<EmptyList text="Belum ada template." />}
        row={(template) => (
          <TableRow key={template.id}>
            <TableCell className="min-w-48 whitespace-normal [overflow-wrap:anywhere]">
              <div className="flex items-center gap-3">
                <ThemePicture theme={template.theme} className="h-14 w-11 shrink-0" />
                <div className="min-w-0">
                  <span className="block font-medium">{template.name}</span>
                  <span className="block text-muted-foreground">Tema {PAGE_THEMES[template.theme].label}</span>
                  <span className="block text-muted-foreground sm:hidden">
                    {KIND_LABEL[template.kind]}, {TIER_LABEL[template.tier]}
                    {!template.isActive && ", nonaktif"}
                  </span>
                </div>
              </div>
            </TableCell>
            <TableCell className="hidden md:table-cell">{KIND_LABEL[template.kind]}</TableCell>
            <TableCell className="hidden sm:table-cell">{TIER_LABEL[template.tier]}</TableCell>
            <TableCell className="hidden tabular-nums lg:table-cell">{template.pages} halaman</TableCell>
            <TableCell className="hidden tabular-nums lg:table-cell">{template.sortOrder}</TableCell>
            <TableCell className="hidden sm:table-cell">
              <ActiveBadge isActive={template.isActive} />
            </TableCell>
            <TableCell className="text-end">
              <RowActions template={template} reload={reload} onOpen={setOpen} />
            </TableCell>
          </TableRow>
        )}
      />
      {open && "edit" in open && <EditTemplateDialog template={open.edit} canEdit={canEdit} {...dialog} />}
      {open && "draft" in open && <NewTemplateDialog draft={open.draft} {...dialog} />}
    </>
  )
}

export function AdminTemplatesScreen() {
  return (
    <StaffOnly>
      <TemplatesTable />
    </StaffOnly>
  )
}
