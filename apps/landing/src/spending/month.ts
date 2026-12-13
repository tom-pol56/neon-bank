/*
 * An invented month, the least first, so the stacks climb away from the words. The stacks are true to it: a coin for
 * every so many dollars, or near it. Sums in cents, as in @neon/case.
 */
import type { Cents } from "@neon/case"
import type { Tone } from "../coins/currencies"

export type Spent = { name: string; sum: Cents; tone: Tone; neon: boolean }
export type Stack = Spent & { coins: number }

export const MONTH: Spent[] = [
  { name: "Subscriptions", sum: 72_97, tone: "tile-send-to", neon: false },
  { name: "Cafés", sum: 118_40, tone: "tile-add-to", neon: true },
  { name: "Transport", sum: 196_30, tone: "action-primary", neon: false },
  { name: "Travel", sum: 284_00, tone: "tile-add-from", neon: true },
  { name: "Groceries", sum: 402_65, tone: "brand-strong", neon: true },
]

export const TOTAL = MONTH.reduce((sum, s) => sum + s.sum, 0)

/** Dollars in a coin. An upright screen has height to spare and no width: its coins are worth half, its stacks twice as high. */
export const worthOf = (tall: boolean) => (tall ? 20 : 40)

export const inStacks = (worth: number): Stack[] => MONTH.map((s) => ({ ...s, coins: Math.round(s.sum / 100 / worth) }))
