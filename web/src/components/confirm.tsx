import { createContext, use, useState, type ReactNode } from "react"
import { CheckboxField } from "@/components/form-fields"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Spinner } from "@/components/ui/spinner"
import { m } from "@/lib/i18n"

export type ConfirmRequest = {
  title: string
  description?: string
  /** Text of the button that goes ahead. */
  action: string
  /** Red button, unless false. */
  destructive?: boolean
  /** When given, this box must be ticked first. */
  acknowledge?: string
  /** Resolves to whether it worked; the dialog stays open when it did not. */
  onConfirm: () => Promise<boolean>
}

const ConfirmContext = createContext<(request: ConfirmRequest) => void>(() => undefined)

/** `confirm({…})` asks before an action that cannot be undone or that other people notice. */
export const useConfirm = () => use(ConfirmContext)

export const deletion = (name: string, onConfirm: ConfirmRequest["onConfirm"]): ConfirmRequest => ({ title: m.deleteTitle(name), description: m.deleteIntro, action: m.delete, onConfirm })

/** One dialog for the whole dashboard, so a menu item can ask without being its trigger. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  // Kept after closing, so the text does not vanish while the dialog fades out.
  const [request, setRequest] = useState<ConfirmRequest | null>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [acknowledged, setAcknowledged] = useState(false)
  const ask = (next: ConfirmRequest) => {
    setRequest(next)
    setAcknowledged(false)
    setOpen(true)
  }
  const proceed = async () => {
    if (!request) return
    setBusy(true)
    const done = await request.onConfirm()
    setBusy(false)
    if (done) setOpen(false)
  }
  return (
    <ConfirmContext value={ask}>
      {children}
      {/* Stays open while the request runs, so its result is not missed. */}
      <AlertDialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="[overflow-wrap:anywhere]">{request?.title}</AlertDialogTitle>
            {request?.description && <AlertDialogDescription>{request.description}</AlertDialogDescription>}
          </AlertDialogHeader>
          {request?.acknowledge && <CheckboxField label={request.acknowledge} checked={acknowledged} onCheckedChange={setAcknowledged} />}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{m.cancel}</AlertDialogCancel>
            <AlertDialogAction variant={request?.destructive === false ? "default" : "destructive"} disabled={busy || (request?.acknowledge !== undefined && !acknowledged)} onClick={() => void proceed()}>
              {busy && <Spinner data-icon="inline-start" />}
              {request?.action}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmContext>
  )
}
