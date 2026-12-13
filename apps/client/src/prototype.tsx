/*
 * Prototype switches (docs/architecture.md, section 5): one global switch for how the server answers the next
 * action, the same on every screen. Screens ask `respond()` and get the answer after a short delay, as from a network.
 * An answer never reaches a screen that was left: Back while Submit was running still sent the details.
 */
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react"

export type Response = "success" | "error" | "no-response"
export const RESPONSES: [Response, string][] = [
  ["success", "Success"],
  ["error", "Error"],
  ["no-response", "No response"],
]

export const ResponseContext = createContext<Response>("success")

/** Resolves with the switch's answer after a network-like delay, if the screen is still there. Stable while the switch stays put. */
export function useRespond() {
  const response = useContext(ResponseContext)
  const onScreen = useRef(false)
  useEffect(() => {
    onScreen.current = true
    return () => { onScreen.current = false }
  }, [])
  return useCallback(
    () =>
      new Promise<Response>((resolve) =>
        setTimeout(() => onScreen.current && resolve(response), response === "no-response" ? 2500 : 900)
      ),
    [response]
  )
}

export const NO_CONNECTION = "We could not reach NEON BANK. Check your connection and try again."

/**
 * Sending something to the bank: `ask` waits for the answer and says whether it was taken; when it was not, `error`
 * holds the words for it. A second press while the first is on its way does nothing: the disabled button alone lets it
 * through until React draws it, and that once made two applications.
 */
export function useSending(failure: { error: string; noResponse?: string }) {
  const respond = useRespond()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")
  const waiting = useRef(false)
  async function ask() {
    if (waiting.current) return false
    waiting.current = true
    setSending(true)
    setError("")
    const answer = await respond()
    waiting.current = false
    setSending(false)
    if (answer === "success") return true
    setError(answer === "error" ? failure.error : (failure.noResponse ?? NO_CONNECTION))
    return false
  }
  return { sending, error, setError, ask }
}

/** Loading a screen's data: once as it opens, and again on Try Again. */
export function useLoad() {
  const respond = useRespond()
  const [state, setState] = useState<"loading" | "error" | "ready">("loading")
  const [attempt, setAttempt] = useState(0)
  // The switch sets the next answer: changed on an open screen, it must not load the screen again.
  const latest = useRef(respond)
  useLayoutEffect(() => {
    latest.current = respond
  })
  useEffect(() => {
    let gone = false
    void latest.current().then((answer) => {
      if (!gone) setState(answer === "success" ? "ready" : "error")
    })
    return () => {
      gone = true
    }
  }, [attempt])
  return {
    state,
    again() {
      setState("loading")
      setAttempt((n) => n + 1)
    },
  }
}

/** A screen with fields says how to fill itself; the panel's «Fill This Screen» and «Auto-fill» call it. */
export const AutofillContext = createContext<(fill: () => void) => () => void>(() => () => {})

export function useAutofill(fill: () => void) {
  const register = useContext(AutofillContext)
  const latest = useRef(fill)
  useLayoutEffect(() => {
    latest.current = fill
  })
  useEffect(() => register(() => latest.current()), [register])
}
