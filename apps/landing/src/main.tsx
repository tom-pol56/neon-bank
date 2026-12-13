import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./landing.css"
import { exampleAccount } from "@neon/case/bank-examples"
import { Hero } from "./hero"
import { Moods } from "./moods"
import { Sections } from "./sections"
import { keepSizes } from "./sizes"

keepSizes()

const account = exampleAccount("alex@example.com", new Date().toISOString())

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <main className="text-fg-primary">
      <Moods />
      <Hero account={account} />
      <Sections account={account} />
    </main>
  </StrictMode>
)
