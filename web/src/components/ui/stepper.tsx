import type { ComponentProps, ReactElement } from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { CheckIcon } from "lucide-react"
import { cn } from "cn"

type StepState = "done" | "current" | "todo"

/** Numbered steps in a row. On a phone only the numbers stay; show the current step's name beside it. */
function Stepper({ className, ...props }: ComponentProps<"ol">) {
  return <ol data-slot="stepper" className={cn("flex w-full items-start", className)} {...props} />
}

function StepperItem({ state, className, ...props }: ComponentProps<"li"> & { state: StepState }) {
  return (
    <li
      data-slot="stepper-item"
      data-state={state}
      aria-current={state === "current" ? "step" : undefined}
      className={cn(
        "group/step relative flex min-w-0 flex-1 flex-col items-center not-first:before:absolute not-first:before:end-1/2 not-first:before:top-5 not-first:before:h-0.5 not-first:before:w-full not-first:before:bg-border data-[state=current]:before:bg-primary data-[state=done]:before:bg-primary",
        className
      )}
      {...props}
    />
  )
}

/** A step that can be opened is given a link or button through `render`; without one it is plain text. */
function StepperTrigger({ className, render, ...props }: useRender.ComponentProps<"span"> & { render?: ReactElement }) {
  return useRender({
    defaultTagName: "span",
    render,
    props: mergeProps<"span">(
      {
        className: cn(
          "relative z-1 flex min-h-11 min-w-0 flex-col items-center gap-1.5 rounded-lg px-1 py-1 text-center text-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 group-data-[state=current]/step:font-medium group-data-[state=current]/step:text-foreground",
          className
        ),
      },
      props
    ),
    state: { slot: "stepper-trigger" },
  })
}

function StepperIndicator({ step, className, ...props }: ComponentProps<"span"> & { step: number }) {
  return (
    <span
      data-slot="stepper-indicator"
      aria-hidden="true"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full border-2 bg-background text-sm font-medium tabular-nums transition-colors group-data-[state=current]/step:border-primary group-data-[state=current]/step:text-primary group-data-[state=done]/step:border-primary group-data-[state=done]/step:bg-primary group-data-[state=done]/step:text-primary-foreground",
        className
      )}
      {...props}
    >
      <CheckIcon className="hidden size-4 group-data-[state=done]/step:block" />
      <span className="group-data-[state=done]/step:hidden">{step}</span>
    </span>
  )
}

function StepperTitle({ className, ...props }: ComponentProps<"span">) {
  return <span data-slot="stepper-title" className={cn("max-w-full truncate max-sm:sr-only", className)} {...props} />
}

export { Stepper, StepperItem, StepperTrigger, StepperIndicator, StepperTitle, type StepState }
