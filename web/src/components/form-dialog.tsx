import { useState, type FormEvent, type ReactElement, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"

type FormDialogProps = {
  title: string
  description?: string
  submitLabel: string
  destructive?: boolean
  /** Resolves to whether to close; without it the form is only for reading. */
  onSave?: ((form: HTMLFormElement) => Promise<boolean>) | undefined
  children: ReactNode
  /** Opens the dialog; leave out when a row menu opens it, and pass `onClose`. */
  trigger?: ReactElement
  onClose?: () => void
}

/** A form in a dialog: closes once saved, stays open with its values when saving fails. */
export function FormDialog({ title, description, submitLabel, destructive, onSave, children, trigger, onClose }: FormDialogProps) {
  const [open, setOpen] = useState(!trigger)
  const [busy, setBusy] = useState(false)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!onSave) return
    setBusy(true)
    const done = await onSave(event.currentTarget)
    setBusy(false)
    if (done) setOpen(false)
  }
  return (
    <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)} onOpenChangeComplete={(next) => !next && onClose?.()}>
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <form onSubmit={(event) => void submit(event)} className="flex min-w-0 flex-col gap-6">
          <DialogHeader>
            <DialogTitle className="[overflow-wrap:anywhere]">{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          <FieldGroup>{children}</FieldGroup>
          {onSave && (
            <DialogFooter>
              <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={busy}>
                {busy && <Spinner data-icon="inline-start" />}
                {submitLabel}
              </Button>
            </DialogFooter>
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}
