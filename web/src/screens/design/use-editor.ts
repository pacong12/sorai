import { useCallback, useMemo, useReducer, useState } from "react"
import { patchElements, withGroups } from "@domain/design/edit"
import type { CardDesign, Design, DesignElement } from "@domain/design/model"
import { sheetAt, type Turned, withSheet } from "@domain/design/sheets"
import { blankDesign } from "@domain/design/samples"

const MAX_STEPS = 100
/** Typing and sliding within this time is one step back. */
const SAME_STEP_MS = 1200

/** The card, and the sheet that has to be in view to see what was done to it. */
type Step = { card: CardDesign; at: number }
type History = { past: Step[]; present: Step; future: Step[]; /** The sheet in view; looking around is not a step. */ view: number; /** What the last change was part of. */ key: string | null; time: number; /** Counts changes by the owner, which are what has to be saved. */ revision: number }
type Action =
  | { type: "change"; update: (design: Design) => Design; key: string | null; time: number }
  | { type: "turn"; update: (card: CardDesign, view: number) => Turned }
  | { type: "view"; at: number }
  | { type: "measure"; id: string; height: number }
  | { type: "undo" }
  | { type: "redo" }

const sheetIn = (card: CardDesign, at: number) => sheetAt(card, at) ?? blankDesign()

function reduce(state: History, action: Action): History {
  const { past, present, future, view, revision } = state
  const add = (next: Step, isSame: boolean, key: string | null, time: number): History => ({ past: isSame ? past : [...past.slice(1 - MAX_STEPS), { card: present.card, at: view }], present: next, future: [], view: next.at, key, time, revision: revision + 1 })
  switch (action.type) {
    case "change": {
      const design = sheetIn(present.card, view)
      const next = action.update(design)
      if (next === design) return state
      // One drag is one step however long it takes.
      const isSame = action.key !== null && action.key === state.key && (action.key.startsWith("drag") || action.time - state.time < SAME_STEP_MS)
      return add({ card: withSheet(present.card, view, next), at: view }, isSame, action.key, action.time)
    }
    case "turn": {
      const next = action.update(present.card, view)
      return next ? add(next, false, null, 0) : state
    }
    case "view":
      return action.at === view || !present.card.sheets[action.at] ? state : { ...state, view: action.at, key: null }
    // A text is as tall as the browser makes it; nobody did that, so it is not a step.
    case "measure":
      return { ...state, present: { ...present, card: withSheet(present.card, view, patchElements(sheetIn(present.card, view), new Set([action.id]), (element) => ({ ...element, h: action.height }))) } }
    case "undo": {
      const previous = past.at(-1)
      return previous ? { past: past.slice(0, -1), present: previous, future: [present, ...future], view: previous.at, key: null, time: 0, revision: revision + 1 } : state
    }
    case "redo": {
      const [next, ...rest] = future
      return next ? { past: [...past, { card: present.card, at: view }], present: next, future: rest, view: next.at, key: null, time: 0, revision: revision + 1 } : state
    }
  }
}

export type Editor = ReturnType<typeof useEditor>

/** The card, the sheet that is worked on, the steps back and forward, and what is picked. */
export function useEditor(initial: CardDesign) {
  const [history, dispatch] = useReducer(reduce, { past: [], present: { card: initial, at: 0 }, future: [], view: 0, key: null, time: 0, revision: 0 })
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set())
  const { view, present: { card } } = history
  const design = useMemo(() => sheetIn(card, view), [card, view])
  // An undone step can take away what was picked, and so does another sheet.
  const picked = useMemo(() => design.elements.filter(({ id }) => chosen.has(id)), [design, chosen])
  const ids = useMemo(() => new Set(picked.map(({ id }) => id)), [picked])

  const change = useCallback((update: (design: Design) => Design, key: string | null = null) => dispatch({ type: "change", update, key, time: Date.now() }), [])
  const patch = useCallback((patched: Partial<DesignElement>, key: string) => change((current) => patchElements(current, ids, (element) => ({ ...element, ...patched }) as DesignElement), `${key}:${[...ids].join()}`), [change, ids])
  const pick = useCallback((next: Iterable<string>) => setChosen(withGroups(design, next)), [design])
  const pickExactly = useCallback((next: Iterable<string>) => setChosen(new Set(next)), [])
  const measure = useCallback((id: string, height: number) => dispatch({ type: "measure", id, height }), [])
  /** Adds, copies, moves or removes whole sheets. */
  const turn = useCallback((update: (card: CardDesign, view: number) => Turned) => dispatch({ type: "turn", update }), [])
  const see = useCallback((at: number) => dispatch({ type: "view", at }), [])
  return {
    card,
    /** Which sheet `design` is. */
    view,
    see,
    turn,
    design,
    revision: history.revision,
    picked,
    ids,
    change,
    /** The same change to everything picked. */
    patch,
    pick,
    pickExactly,
    measure,
    undo: history.past.length > 0 ? () => dispatch({ type: "undo" }) : null,
    redo: history.future.length > 0 ? () => dispatch({ type: "redo" }) : null,
  }
}
