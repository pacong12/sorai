import { PLATFORM_ROLE_LABELS, PLATFORM_ROLES, type PlatformRole } from "@domain/platform-roles"
import { useState } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { useSessionUser } from "@/app/session"
import { Badge } from "@/components/ui/badge"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "@/lib/api"
import { messageText } from "@/lib/messages"
import { EmptyRows, SearchBar, StaffOnly, formatDate, useAdminData } from "./admin-kit"

const userSchema = z.object({ id: z.string(), name: z.string(), email: z.string(), platformRole: z.string(), createdAt: z.string(), pages: z.number() })
const listSchema = z.object({ users: z.array(userSchema) })
const roleSchema = z.object({ platformRole: z.enum(PLATFORM_ROLES) })

const isRole = (value: string): value is PlatformRole => (PLATFORM_ROLES as readonly string[]).includes(value)
const roleLabel = (value: string) => (isRole(value) ? PLATFORM_ROLE_LABELS[value] : value)

/** Only a super admin can change roles, and never their own (the API enforces both). */
function RoleCell({ id, role, onDone }: { id: string; role: string; onDone: () => void }) {
  const me = useSessionUser()
  if (me.platformRole !== "super_admin" || me.id === id) return <Badge variant="outline">{roleLabel(role)}</Badge>
  const change = async (next: string) => {
    const result = await api(`/admin/users/${id}/role`, roleSchema, { method: "POST", body: { role: next } })
    if (result.ok) toast.success(messageText("ok_saved"))
    else toast.error(messageText(result.code))
    onDone()
  }
  return (
    <NativeSelect aria-label="Role" value={role} onChange={(event) => void change(event.target.value)}>
      {PLATFORM_ROLES.map((option) => (
        <NativeSelectOption key={option} value={option}>
          {PLATFORM_ROLE_LABELS[option]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  )
}

function UsersTable() {
  const [query, setQuery] = useState("")
  const { data, reload } = useAdminData(`/admin/users?q=${encodeURIComponent(query)}`, listSchema)
  return (
    <div className="flex flex-col gap-4">
      <SearchBar label="Cari nama atau email" onSearch={setQuery} />
      {data && data.users.length === 0 ? (
        <EmptyRows text="Tidak ada pengguna." />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pengguna</TableHead>
                <TableHead>Halaman</TableHead>
                <TableHead>Daftar</TableHead>
                <TableHead>Role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.users ?? []).map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="max-w-72">
                    <div className="truncate font-medium">{user.name}</div>
                    <div className="truncate text-sm text-muted-foreground">{user.email}</div>
                  </TableCell>
                  <TableCell className="tabular-nums">{user.pages}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(user.createdAt)}</TableCell>
                  <TableCell>
                    <RoleCell id={user.id} role={user.platformRole} onDone={() => void reload()} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

export function AdminUsersScreen() {
  return (
    <StaffOnly>
      <UsersTable />
    </StaffOnly>
  )
}
