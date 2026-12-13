/*
 * The phone's page of the demo: the client app, embedded, over the store of the page around it.
 * Sending puts the client's application in the store; every change there (the operator's decision) draws the client
 * again, so Home shows the answer at once. Opened alone, it has a store of its own and works as the client does.
 */
import { StrictMode, useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import { createStore } from "@neon/case"
import { App } from "@/app"
import "./bridge.ts"
import "./phone.css"

const around = window.parent === window ? undefined : window.parent
const store = around?.neonStore ?? createStore()

function Phone() {
  const [, setVersion] = useState(0)
  useEffect(() => store.subscribe(() => setVersion((v) => v + 1)), [])
  return <App embedded onApplication={store.upsert} latest={store.get} accountOf={store.account} onAccount={store.putAccount} onControls={around?.neonPhone} />
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Phone />
  </StrictMode>
)
