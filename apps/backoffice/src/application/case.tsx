/* The open case: the application, what was found in it, who looks at it and when. A decision goes through here. */
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react"
import { transition, type Action, type Application, type Moment, type Operator } from "@neon/case"
import { useStore } from "../prototype.tsx"
import { findings, type Finding } from "./checks.ts"

type Case = {
  application: Application
  /** The moment the screen judges by (findings, waiting time); `clock` dates a decision when it is made. */
  now: Moment
  clock: () => Moment
  /** Who is signed in: every decision names them. */
  operator: Operator
  found: Finding[]
  decide: (action: Action) => void
}
const CaseContext = createContext<Case | null>(null)

const never = () => () => {}

/** One case in memory: a decision goes through the model's `transition` and nowhere else. */
export function CaseProvider({ application: initial, now, clock, operator, children }: {
  application: Application
  now: Moment
  clock: () => Moment
  operator: Operator
  children: ReactNode
}) {
  // In the demo the store holds the case: the client may send again while it is open.
  const store = useStore()
  const live = useSyncExternalStore(store?.subscribe ?? never, () => store?.get(initial.id))
  const [local, setLocal] = useState(initial)
  const application = live ?? local
  function decide(action: Action) {
    // The screen offers only what is allowed: a refusal here is a fault of the screen.
    if (store) {
      const done = store.apply(application.id, action)
      if (!done.ok) throw new Error(done.error)
    } else {
      const done = transition(application, action)
      if (!done.ok) throw new Error(done.error)
      setLocal(done.application)
    }
  }
  return <CaseContext value={{ application, now, clock, operator, found: findings(application, now), decide }}>{children}</CaseContext>
}

export function useCase() {
  const value = useContext(CaseContext)
  if (!value) throw new Error("useCase outside CaseProvider")
  return value
}
