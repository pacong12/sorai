import { createContext, use, useEffect, useRef, type RefObject } from "react"

/** Saves what is on screen; false keeps the owner on this step. */
export type Saver = () => Promise<boolean>

/** Set by the setup steps, whose "next" button saves for every section on screen. */
export const StepContext = createContext<Set<RefObject<Saver>> | null>(null)

/** Inside the steps: true, and the section leaves out its own save button. */
export function useStepSave(save: Saver): boolean {
  const savers = use(StepContext)
  const latest = useRef(save)
  useEffect(() => {
    latest.current = save
  })
  useEffect(() => {
    savers?.add(latest)
    return () => void savers?.delete(latest)
  }, [savers])
  return savers !== null
}

const snapshot = (form: HTMLFormElement | null) => (form ? JSON.stringify([...new FormData(form)]) : "")

/** The same for a form: an unchanged one is not sent, and an invalid one points at the field. */
export function useStepForm(form: RefObject<HTMLFormElement | null>, save: (form: HTMLFormElement) => Promise<boolean>): boolean {
  const before = useRef("")
  useEffect(() => {
    before.current = snapshot(form.current)
  }, [form])
  return useStepSave(async () => {
    const current = form.current
    if (!current || snapshot(current) === before.current) return true
    if (!current.reportValidity()) return false
    const saved = await save(current)
    if (saved) before.current = snapshot(current)
    return saved
  })
}
