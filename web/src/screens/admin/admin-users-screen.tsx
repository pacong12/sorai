import { PLATFORM_ROLE_LABELS, PLATFORM_ROLES, type PlatformRole } from "@domain/platform-roles"
import { UserCogIcon } from "lucide-react"
import { useState } from "react"
import { z } from "zod"
import { useSessionUser } from "@/app/session"
import { ListCard, RowMenu, type Column } from "@/components/data-list"
import { FormDialog } from "@/components/form-dialog"
import { formValues, SelectField, type Option } from "@/components/form-fields"
import { Badge } from "@/components/ui/badge"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { TableCell, TableRow } from "@/components/ui/table"
import { UserAvatar } from "@/components/user-avatar"
import { useApi, useChange } from "@/lib/use-api"
import { useList, useSettled } from "@/lib/use-list"
import { StaffOnly, formatDate, useIsSuperAdmin } from "./admin-kit"

const userSchema = z.object({ id: z.string(), name: z.string(), email: z.string(), platformRole: z.string(), createdAt: z.string(), pages: z.number() })
const listSchema = z.object({ users: z.array(userSchema) })
type User = z.infer<typeof userSchema>

const isRole = (value: string): value is PlatformRole => (PLATFORM_ROLES as readonly string[]).includes(value)
const roleLabel = (value: string) => (isRole(value) ? PLATFORM_ROLE_LABELS[value] : value)
const ROLE_OPTIONS: Option[] = PLATFORM_ROLES.map((role) => [role, PLATFORM_ROLE_LABELS[role]])

const BASE_COLUMNS: Column[] = [
  { label: "Pengguna", by: "name" },
  { label: "Halaman", by: "pages", className: "hidden sm:table-cell" },
  { label: "Daftar", by: "created", className: "hidden md:table-cell" },
  { label: "Role", by: "role" },
]
const SORTS = {
  name: (user: User) => user.name,
  pages: (user: User) => user.pages,
  created: (user: User) => user.createdAt,
  role: (user: User) => roleLabel(user.platformRole),
}

function RoleDialog({ user, reload, onClose }: { user: User; reload: () => Promise<void>; onClose: () => void }) {
  const { send } = useChange(reload)
  return (
    <FormDialog
      title={`Ubah role ${user.name}`}
      description={`${user.email}. Admin bisa membuka data semua pelanggan; perubahan tercatat di audit log.`}
      submitLabel="Simpan role"
      onSave={(form) => send(`/admin/users/${user.id}/role`, { body: formValues(form), done: "ok_role" })}
      onClose={onClose}
    >
      <SelectField label="Role" name="role" options={ROLE_OPTIONS} defaultValue={user.platformRole} />
    </FormDialog>
  )
}

function UsersTable() {
  const me = useSessionUser()
  const canEdit = useIsSuperAdmin()
  const search = useState("")
  const query = useSettled(search[0].trim())
  const { data, error, reload } = useApi(`/admin/users?q=${encodeURIComponent(query)}`, listSchema)
  const [editing, setEditing] = useState<User | null>(null)
  const list = useList(data?.users ?? [], { search, filter: (user, role) => user.platformRole === role, sorts: SORTS })
  return (
    <>
      <ListCard
        title="Pengguna"
        description="Semua akun pelanggan dan admin. Tabel memuat 500 pendaftar terbaru; pencarian mencakup semuanya."
        list={list}
        searchLabel="Cari nama atau email"
        filter={{ label: "Role", options: ROLE_OPTIONS }}
        columns={canEdit ? [...BASE_COLUMNS, { label: "Aksi", className: "text-end" }] : BASE_COLUMNS}
        data={data}
        error={error}
        onRetry={reload}
        row={(user) => (
          <TableRow key={user.id}>
            <TableCell className="max-w-72 min-w-36 whitespace-normal [overflow-wrap:anywhere]">
              <div className="flex items-center gap-3">
                <UserAvatar user={user} />
                <div className="min-w-0">
                  <span className="block font-medium">{user.name}</span>
                  <span className="block text-muted-foreground">{user.email}</span>
                </div>
              </div>
            </TableCell>
            <TableCell className="hidden tabular-nums sm:table-cell">{user.pages}</TableCell>
            <TableCell className="hidden md:table-cell">{formatDate(user.createdAt)}</TableCell>
            <TableCell>
              <Badge variant={user.platformRole === "customer" ? "outline" : "secondary"}>{roleLabel(user.platformRole)}</Badge>
            </TableCell>
            {canEdit && (
              <TableCell className="text-end">
                {/* Nobody changes their own role; the API refuses it too. */}
                {user.id !== me.id && (
                  <RowMenu name={user.name}>
                    <DropdownMenuItem onClick={() => setEditing(user)}>
                      <UserCogIcon />
                      Ubah role
                    </DropdownMenuItem>
                  </RowMenu>
                )}
              </TableCell>
            )}
          </TableRow>
        )}
      />
      {editing && <RoleDialog user={editing} reload={reload} onClose={() => setEditing(null)} />}
    </>
  )
}

export function AdminUsersScreen() {
  return (
    <StaffOnly>
      <UsersTable />
    </StaffOnly>
  )
}
