import type { ReactNode } from "react"
import { m } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { Stepper, StepperIndicator, StepperItem, StepperTitle, StepperTrigger, type StepState } from "@/components/ui/stepper"

export type Step = { id: string; title: string; state: StepState; /** Left out for steps that cannot be opened from here. */ onOpen?: (() => void) | undefined }

export function PageSteps({ steps }: { steps: readonly Step[] }) {
  const index = steps.findIndex(({ state }) => state === "current")
  const current = steps[index]
  return (
    <nav aria-label={m.stepOf(index + 1, steps.length)} className="flex flex-col gap-2">
      <Stepper>
        {steps.map(({ id, title, state, onOpen }, position) => (
          <StepperItem key={id} state={state}>
            <StepperTrigger render={onOpen ? <Button variant="ghost" onClick={onOpen} className="h-auto" /> : undefined}>
              <StepperIndicator step={position + 1} />
              <StepperTitle>{title}</StepperTitle>
            </StepperTrigger>
          </StepperItem>
        ))}
      </Stepper>
      <p className="text-center text-sm sm:hidden">
        <span className="text-muted-foreground">{m.stepOf(index + 1, steps.length)}: </span>
        <span className="font-medium">{current?.title}</span>
      </p>
    </nav>
  )
}

/** The buttons that move between steps, always at the bottom edge of the screen. */
export function StepBar({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-0 z-10 -mx-4 mt-auto -mb-4 flex items-center justify-between gap-2 border-t bg-background px-4 py-3 lg:-mx-6 lg:-mb-6 lg:px-6">{children}</div>
}

/** The occasion decides which steps a page has. */
export const stepTitles = (kind: "invitation" | "card"): readonly (readonly [id: string, title: string])[] => [
  ["kind", m.steps.kind],
  ["look", m.lookTitle],
  ["parts", m.partsTitle],
  ...(kind === "invitation" ? ([["people", m.steps.people], ["events", m.eventsTitle], ["content", m.steps.content]] as const) : ([["content", m.steps.message]] as const)),
  ["photos", m.steps.photos],
  ["publish", m.publish],
]
