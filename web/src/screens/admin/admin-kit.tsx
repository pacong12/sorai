import { isStaff } from "@domain/platform-roles"
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react"
import { Navigate } from "react-router"
import { toast } from "sonner"
import type { z } from "zod"
import { useSessionUser } from "@/app/session"
import { Button } from "@/components/ui/button"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { messageText } from "@/lib/messages"

/** Non-staff never see admin screens; the API also answers them with 404. */
export function StaffOnly({ children }: { children: ReactNode }) {
  const user = useSessionUser()
  return isStaff(user.platformRole) ? children : <Navigate to="/" replace />
}

/** Loads an admin list; `reload` re-fetches after a change. */
export function useAdminData<S extends z.ZodType>(path: string, schema: S) {
  const [data, setData] = useState<z.infer<S> | null>(null)
  const reload = useCallback(async () => {
    const result = await api(path, schema)
    if (result.ok) setData(result.data)
    else toast.error(messageText(result.code))
  }, [path, schema])
  useEffect(() => {
    void reload()
  }, [reload])
  return { data, reload }
}

export function SearchBar({ label, onSearch }: { label: string; onSearch: (query: string) => void }) {
  const [value, setValue] = useState("")
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onSearch(value.trim())
  }
  return (
    <form onSubmit={submit} role="search" className="flex flex-wrap gap-2">
      <Input aria-label={label} placeholder={label} value={value} maxLength={80} onChange={(event) => setValue(event.target.value)} className="min-w-0 flex-1 basis-60" />
      <Button type="submit" variant="outline">
        Cari
      </Button>
    </form>
  )
}

export function EmptyRows({ text }: { text: string }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{text}</EmptyTitle>
      </EmptyHeader>
    </Empty>
  )
}

export const formatDate = (iso: string | number) =>
  new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso))

export const formatRupiah = (amount: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount)

/** Only a super admin edits the catalog; support admins see the same form read-only. */
export function useCanEditCatalog() {
  return useSessionUser().platformRole === "super_admin"
}

export function CheckField({ name, label, defaultChecked, disabled }: { name: string; label: string; defaultChecked: boolean; disabled: boolean }) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} disabled={disabled} className="size-4 accent-primary" />
      {label}
    </label>
  )
}
