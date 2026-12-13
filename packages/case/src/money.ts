/*
 * Money as the bank counts it: integer cents, never floats (0.1 + 0.2 is not 0.3 in floating point).
 * One currency, US dollars. Typed text becomes cents here and cents become text here, nowhere else.
 */

/** A whole number of cents. */
export type Cents = number

export type Parsed = { ok: true; cents: Cents } | { ok: false; error: string }

/**
 * What a person typed → cents. Accepts «200», «200.5», «1,200.50», «$12»; refuses a third decimal, letters and
 * a second point. An empty field is not an error (rules 6): it says so with `empty`, and the screen keeps its
 * button disabled without turning red.
 */
export function parseAmount(typed: string): Parsed | { ok: false; error: ""; empty: true } {
  const text = typed.trim().replace(/^\$/, "").replace(/,/g, "")
  if (text === "") return { ok: false, error: "", empty: true }
  const match = /^(\d{1,9})(?:\.(\d{0,2}))?$/.exec(text)
  if (!match) {
    if (/^\d+\.\d{3,}$/.test(text)) return { ok: false, error: "An amount has at most two digits after the point." }
    return { ok: false, error: "Use digits and one point, like 25.50." }
  }
  const whole = Number(match[1])
  const fraction = Number((match[2] ?? "").padEnd(2, "0"))
  return { ok: true, cents: whole * 100 + fraction }
}

/** Cents → «$1,234.00»; `signed` puts «+» on credits and «−» (the minus sign, not a hyphen) on debits. */
export function formatMoney(cents: Cents, { signed = false }: { signed?: boolean } = {}) {
  if (!Number.isInteger(cents)) throw new Error(`Not whole cents: ${cents}`)
  const abs = Math.abs(cents)
  const whole = Math.floor(abs / 100).toLocaleString("en-US")
  const text = `$${whole}.${String(abs % 100).padStart(2, "0")}`
  if (!signed || cents === 0) return cents < 0 ? `−${text}` : text
  return `${cents > 0 ? "+" : "−"}${text}`
}

/** Cents → what a field shows when filled for the person: «1200.50», no symbol, no separators. */
export const typedAmount = (cents: Cents) => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`
