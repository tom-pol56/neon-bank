/*
 * What stands in for the bank's server: the applications and accounts it holds, how it answers, what time it is.
 *   - Alone, the back-office holds invented data: the 12 examples, 120 with a generated crowd, or none (the empty
 *     queue). The strip on top chooses; the choice is kept for the tab, so a reload keeps it.
 *   - In the demo the store holds the applications, and there is nothing to choose.
 *   - A screen loads and a decision goes through. How they look when the server fails has no switch: to someone who
 *     looks for the first time it is noise. The browser checks reach it through sessionStorage (`LOAD`, `ANSWER`).
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { CROWD, EXAMPLES, EXAMPLES_NOW } from "@neon/case/examples"
import { accountsFor } from "@neon/case/bank-examples"
import { createStore, type Application, type Moment, type Store } from "@neon/case"
import { Button } from "@neon/ui/components/button"

const DATA = "nb-backoffice-data"
const LOAD = "nb-backoffice-load"
const ANSWER = "nb-backoffice-response"

const ANSWERS = ["success", "error", "no-response"] as const
export type Response = (typeof ANSWERS)[number]
const LOADS = ["ready", "loading", "error"] as const
export type Load = (typeof LOADS)[number]

const DATA_SETS = ["typical", "many", "none"] as const
type DataSet = (typeof DATA_SETS)[number]
const DATA_LABEL: Record<DataSet, string> = { typical: "Typical", many: "Many", none: "None" }
const HELD: Record<DataSet, Application[]> = { typical: EXAMPLES, many: [...EXAMPLES, ...CROWD], none: [] }

export const NO_CONNECTION = "We could not reach NEON BANK. Check your connection and try again."

/** The kept choice, or the first one. */
function stored<T extends string>(key: string, values: readonly T[]): T {
  try {
    const value = sessionStorage.getItem(key)
    return values.find((v) => v === value) ?? values[0]!
  } catch {
    return values[0]!
  }
}

type Server = {
  data: DataSet
  setData: (data: DataSet) => void
  store?: Store
  /** Where the accounts are: the demo's store, or, alone, one of the back-office's own over the examples. */
  accounts: Store
}
// Alone, the verified examples' accounts, built by the model at the scene's moment, in a store of the page's own.
const ALONE = createStore([], accountsFor(EXAMPLES, EXAMPLES_NOW))
const ServerContext = createContext<Server>({ data: "typical", setData: () => {}, accounts: ALONE })

export function ServerProvider({ store, children }: { store?: Store; children: ReactNode }) {
  const [data, setChosen] = useState(() => stored(DATA, DATA_SETS))
  function setData(next: DataSet) {
    setChosen(next)
    try {
      sessionStorage.setItem(DATA, next)
    } catch {
      // A private window or blocked storage: the choice still works for this page.
    }
  }
  return <ServerContext value={{ data, setData, store, accounts: store ?? ALONE }}>{children}</ServerContext>
}

const never = () => () => {}
const none = () => undefined

/** The applications the server holds now. */
export function useHeld() {
  const { data, store } = useContext(ServerContext)
  const live = useSyncExternalStore(store?.subscribe ?? never, store?.all ?? none)
  return live ?? HELD[data]
}

/** The clients' accounts, kept current, and the store their decisions go to. */
export function useAccounts() {
  const { accounts } = useContext(ServerContext)
  return { accounts: useSyncExternalStore(accounts.subscribe, accounts.accounts), apply: accounts.applyAccount }
}

/** The demo's store, or none when the back-office runs alone. */
export const useStore = () => useContext(ServerContext).store

/*
 * Time. Alone, the examples are a scene frozen at EXAMPLES_NOW: findings and waiting are judged then, and a decision
 * is dated by a clock that runs on from it. In the demo the applications come from the phone with the real
 * time, so both are the real clock.
 */
const opened = Date.now()
const exampleClock = (): Moment => new Date(Date.parse(EXAMPLES_NOW) + (Date.now() - opened)).toISOString()
const realClock = (): Moment => new Date().toISOString()

export function useTime(): { now: Moment; clock: () => Moment } {
  return useStore() ? { now: realClock(), clock: realClock } : { now: EXAMPLES_NOW, clock: exampleClock }
}

/** A screen's load: a short skeleton, then the screen or an error. `again` asks once more; a new `key` does too. */
export function useScreenLoad(key: unknown = null): { state: Load; again: () => void } {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<Load>("loading")
  useEffect(() => {
    setState("loading")
    const t = setTimeout(() => setState(stored(LOAD, LOADS)), 400)
    return () => clearTimeout(t)
  }, [attempt, key])
  return { state, again: () => setAttempt((n) => n + 1) }
}

/** Sending a decision: resolves with the server's answer after a network-like delay, if the screen is still there. */
export function useRespond() {
  const onScreen = useRef(false)
  useEffect(() => {
    onScreen.current = true
    return () => {
      onScreen.current = false
    }
  }, [])
  return useCallback(() => {
    // Read when pressed, so a check can change it between two presses without a reload.
    const answer = stored(ANSWER, ANSWERS)
    return new Promise<Response>((resolve) => setTimeout(() => onScreen.current && resolve(answer), answer === "no-response" ? 2500 : 900))
  }, [])
}

/** A thin strip above the product, in S: it is the prototype's, not the operator's. Only where there is a choice. */
export function PrototypeStrip() {
  const { data, setData, store } = useContext(ServerContext)
  if (store) return null
  return (
    <aside aria-label="Prototype" data-density="s" className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-line-subtle bg-surface-panel px-(--nb-page-px) py-1.5">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span id="server-data" className="text-xs text-fg-secondary">Data</span>
        <span role="group" aria-labelledby="server-data" className="flex flex-wrap gap-1">
          {DATA_SETS.map((set) => (
            <Button key={set} variant={set === data ? "primary" : "ghost"} aria-pressed={set === data} onClick={() => setData(set)}>
              {DATA_LABEL[set]}
            </Button>
          ))}
        </span>
      </span>
      <span className="text-xs text-fg-secondary lg:ml-auto">A made-up bank for a portfolio, synthetic data</span>
    </aside>
  )
}
