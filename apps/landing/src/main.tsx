/* The bank's page: six blocks, a screen each, over one background. Each block has its own folder. */
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./landing.css"
import { exampleAccount } from "@neon/case/bank-examples"
import { Desk } from "./desk/desk"
import { Freezing } from "./freezing/freezing"
import { Hero } from "./hero/hero"
import { Opening } from "./opening/opening"
import { Moods } from "./page/moods"
import { keepSizes, useTall } from "./page/sizes"
import { Spending } from "./spending/spending"
import { Way } from "./way/way"

const account = exampleAccount("alex@example.com", new Date().toISOString())

function Landing() {
  const tall = useTall()
  // The window turned to the other shape: these two are laid out anew.
  const shape = tall ? "tall" : "wide"
  return (
    <main className="text-fg-primary">
      <Moods />
      <Hero account={account} tall={tall} />
      <Opening />
      <Freezing account={account} />
      <Spending key={`spending-${shape}`} tall={tall} />
      <Desk key={`desk-${shape}`} tall={tall} />
      <Way />
    </main>
  )
}

keepSizes()
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Landing />
  </StrictMode>
)
