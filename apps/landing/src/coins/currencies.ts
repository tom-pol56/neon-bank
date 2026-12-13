/*
 * The coins: what one throw of each is worth. The rates are samples, fixed on purpose: the page says so, and nothing
 * here pretends to be a live market. Amounts are in the currency's whole units, the result in cents, as in @neon/case.
 */
import type { Cents } from "@neon/case"
import type { Sign } from "./glyphs"

/** The role the coin takes its light from (packages/tokens). */
export type Tone = "brand-strong" | "action-primary" | "tile-add-from" | "tile-add-to" | "tile-send-from" | "tile-send-to" | "card-face-bg"

export type Currency = { code: string; sign: Sign; name: string; amount: number; rate: number; tone: Tone }

export const CURRENCIES: Currency[] = [
  { code: "EUR", sign: "€", name: "euros", amount: 50, rate: 1.17, tone: "action-primary" },
  { code: "GBP", sign: "£", name: "pounds", amount: 20, rate: 1.33, tone: "tile-add-from" },
  { code: "JPY", sign: "¥", name: "yen", amount: 5000, rate: 0.0064, tone: "tile-send-to" },
  { code: "UAH", sign: "₴", name: "hryvnias", amount: 1000, rate: 0.024, tone: "tile-add-to" },
  { code: "INR", sign: "₹", name: "rupees", amount: 2000, rate: 0.0113, tone: "card-face-bg" },
  { code: "USD", sign: "$", name: "dollars", amount: 25, rate: 1, tone: "brand-strong" },
]

export const inDollars = (c: Currency): Cents => Math.round(c.amount * c.rate * 100)
export const asWritten = (c: Currency) => `${c.sign}${c.amount.toLocaleString("en-US")}`
