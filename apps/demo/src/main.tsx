/*
 * The demo: the client's phone beside the back-office, over one store in memory. Nothing is stored and nothing leaves
 * the page, so a reload starts the scene again. It starts with five of the examples (three in review, one for the
 * client, one verified, with the account it opened) moved to this moment, so the queue has cases to open without a
 * crowd; the phone's application joins them when it is sent.
 */
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { createStore } from "@neon/case"
import { accountsFor } from "@neon/case/bank-examples"
import { examplesAt, SCENE } from "@neon/case/examples"
import "./bridge.ts"
import "./demo.css"
import { Demo } from "./demo.tsx"
import { DemoHints } from "./hints.tsx"

const startedAt = new Date().toISOString()
const applications = examplesAt(startedAt, SCENE)
const store = createStore(applications, accountsFor(applications, startedAt))
// Before the phone's frame is drawn: its page looks for the store as it starts.
window.neonStore = store

/** The hints are always there; `?tips=off` is for the browser checks' own walk. */
const hints = new URLSearchParams(window.location.search).get("tips") !== "off"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Demo store={store} />
    {hints && <DemoHints store={store} scene={new Set(applications.map((a) => a.id))} />}
  </StrictMode>
)
