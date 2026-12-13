/*
 * The client's account: locked until the application is verified, then open with a card.
 *
 * The ledger is only appended to, and **the balance is derived from it**, never stored beside it: two numbers that
 * must agree eventually do not. `move` is a pure function and the only way money moves (as `transition` is for the
 * application): the time and the ids come from the caller, the account passed in is never changed.
 *
 * Every money action carries its id. The same id twice is refused: Try Again after «No response» sends the same id,
 * so one transfer can never go out twice, whatever the network did.
 */
import type { Moment } from "./dates.ts"
import { findPerson, type Merchant, type Party, type Person, OWN_BANK } from "./directory.ts"
import { formatMoney, type Cents } from "./money.ts"
import { joinReviews, restrictedWithNews, rulesHit, type Review, type ReviewAnswer, type ReviewStatus } from "./monitoring.ts"
import type { Operator } from "./application.ts"

export type TransactionKind = "top-up" | "sent" | "received" | "card"

export type Transaction = {
  id: string
  at: Moment
  kind: TransactionKind
  /** Always positive; the kind says which way it went. */
  amount: Cents
  fee: Cents
  status: "completed" | "failed"
  party: Party
  /** What the sender wrote; empty when nothing. */
  comment: string
  /** Why a failed one failed, in the client's words; empty when it went through. */
  failure: string
}

export type Card = {
  /** 16 invented digits that fail the Luhn check, so they can never be a real card's. */
  number: string
  expires: string
  cvv: string
  frozen: boolean
  /** How much the card may spend in a calendar month. */
  monthlyLimit: Cents
}

/**
 * Money asked between customers. Not money until paid: kept apart from the ledger, so the
 * balance never counts it. `out`: the client asked `from` to pay them (waiting → paid, the money arriving as a
 * received transfer, or cancelled). `in`: `from` asks the client to pay (waiting → paid, sent through the same
 * checks as any transfer, or declined).
 */
export type MoneyRequest = {
  id: string
  at: Moment
  direction: "out" | "in"
  /** The other customer. */
  from: string
  amount: Cents
  note: string
  status: "waiting" | "paid" | "cancelled" | "declined"
  settledAt: Moment | null
  /** The transaction that paid it. */
  paidBy: string | null
}

export type Account = {
  id: string
  /** The e-mail the application was sent with: the account belongs to that client. */
  owner: string
  status: "locked" | "open"
  openedAt: Moment | null
  limits: { perTransfer: Cents; perDay: Cents; topUp: Cents }
  card: Card | null
  ledger: Transaction[]
  requests: MoneyRequest[]
  /** The bank's reviews of transactions, opened by the rules when a transaction is recorded. */
  reviews: Review[]
  /** Set by an operator from a review: sending, requests and card payments stop; money still comes in. */
  restriction: { at: Moment; review: string } | null
}

export const LIMITS = { perTransfer: 5_000_00, perDay: 10_000_00, topUp: 10_000_00 }
/** The monthly limits a client may choose for the card, in whole dollars. */
export const CARD_LIMIT = { min: 100_00, max: 10_000_00, start: 2_000_00 }
export const COMMENT_MAX = 140
/** Transfers between NEON BANK customers are free. */
export const TRANSFER_FEE = 0

export type MoneyAction =
  | { type: "open"; at: Moment }
  | { type: "top-up"; id: string; at: Moment; amount: Cents }
  | { type: "send"; id: string; at: Moment; amount: Cents; to: string; comment: string }
  | { type: "receive"; id: string; at: Moment; amount: Cents; from: string; comment: string }
  | { type: "card-payment"; id: string; at: Moment; amount: Cents; merchant: Merchant }
  | { type: "freeze" | "unfreeze"; at: Moment }
  | { type: "set-limit"; at: Moment; monthlyLimit: Cents }
  | { type: "request"; id: string; at: Moment; amount: Cents; from: string; note: string }
  /** The other customer paid: `id` is the payment's, `request` the request's. */
  | { type: "request-paid"; id: string; request: string; at: Moment }
  | { type: "request-cancel"; request: string; at: Moment }
  /** Another customer asks the client for money (the prototype and the examples make these). */
  | { type: "request-in"; id: string; at: Moment; amount: Cents; from: string; note: string }
  | { type: "request-pay"; id: string; request: string; at: Moment }
  | { type: "request-decline"; request: string; at: Moment }
  /** The bank on a review: every step names its operator and keeps an internal note. */
  | { type: "review-clear" | "review-ask" | "review-restrict" | "review-lift"; review: string; at: Moment; by: Operator; note: string }
  /** The client answers «where did the money come from». */
  | { type: "review-answer"; review: string; at: Moment; answer: ReviewAnswer }
  /** The client asks support to look again at a restriction: once per operator decision. */
  | { type: "review-appeal"; review: string; at: Moment; note: string }

/** Why a move was refused: a code for the screen to place the message, and the message. */
export type Refusal =
  | "locked" | "open" | "no-card" | "duplicate" | "amount" | "balance" | "per-transfer" | "per-day" | "top-up-limit"
  | "self" | "unknown-recipient" | "comment" | "frozen" | "not-frozen" | "card-limit" | "no-request" | "settled"
  | "restricted" | "no-review" | "review-state" | "note" | "answer"

export type MoveResult =
  | { ok: true; account: Account; transaction?: Transaction }
  | { ok: false; refusal: Refusal; error: string }

export const newAccount = (id: string, owner: string): Account => ({
  id, owner, status: "locked", openedAt: null, limits: { ...LIMITS }, card: null, ledger: [], requests: [], reviews: [], restriction: null,
})

/** What a transaction did to the balance: credits in, debits with their fee out, failed ones nothing. */
export function effect(t: Transaction): Cents {
  if (t.status !== "completed") return 0
  return t.kind === "top-up" || t.kind === "received" ? t.amount : -(t.amount + t.fee)
}

export const balance = (account: Account): Cents => account.ledger.reduce((sum, t) => sum + effect(t), 0)

/** Sent on the UTC day of `at`, completed transfers only. */
export const sentOn = (account: Account, at: Moment) =>
  account.ledger.filter((t) => t.kind === "sent" && t.status === "completed" && t.at.slice(0, 10) === at.slice(0, 10)).reduce((s, t) => s + t.amount, 0)

/** Spent by card in the UTC month of `at`. */
export const cardSpentIn = (account: Account, at: Moment) =>
  account.ledger.filter((t) => t.kind === "card" && t.status === "completed" && t.at.slice(0, 7) === at.slice(0, 7)).reduce((s, t) => s + t.amount, 0)

/** How much one transfer may carry now: the smallest of the balance, one transfer's limit and what is left of today. */
export const canSend = (account: Account, at: Moment) =>
  Math.max(0, Math.min(balance(account) - TRANSFER_FEE, account.limits.perTransfer, account.limits.perDay - sentOn(account, at)))

const refuse = (refusal: Refusal, error: string): MoveResult => ({ ok: false, refusal, error })

/** A transfer's or a top-up's amount: whole cents above zero. */
function amountProblem(amount: Cents) {
  return Number.isInteger(amount) && amount > 0 ? "" : "Enter an amount above $0.00."
}

/** The card, made when the account opens: invented digits from the account's id, chosen to fail the Luhn check. */
export function issueCard(accountId: string, at: Moment): Card {
  let seed = [...accountId].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7)
  const digit = () => {
    seed = (seed * 1103515245 + 12345) >>> 0
    return String((seed >>> 16) % 10)
  }
  // 9 is the first digit no card network uses; the last digit is then set so the whole number fails Luhn.
  const body = "9" + Array.from({ length: 14 }, digit).join("")
  const good = luhnDigit(body)
  const number = body + String((good + 5) % 10)
  const year = Number(at.slice(2, 4)) + 4
  return { number, expires: `${at.slice(5, 7)}/${String(year).padStart(2, "0")}`, cvv: digit() + digit() + digit(), frozen: false, monthlyLimit: CARD_LIMIT.start }
}

/** The check digit that would make `body` pass the Luhn check. */
export function luhnDigit(body: string) {
  const sum = [...body].reverse().reduce((s, ch, i) => {
    const d = Number(ch) * (i % 2 === 0 ? 2 : 1)
    return s + (d > 9 ? d - 9 : d)
  }, 0)
  return (10 - (sum % 10)) % 10
}

export const passesLuhn = (number: string) => luhnDigit(number.slice(0, -1)) === Number(number.at(-1))

/**
 * Where another bank sends money to this account: a 12-digit account number and a 9-digit routing
 * number, invented from the account's id. The routing number starts with 99, which no US bank is given, and its
 * last digit is chosen to fail the ABA check: neither can be a real bank's.
 */
export function accountDetails(accountId: string) {
  let seed = [...accountId].reduce((h, ch) => (h * 33 + ch.charCodeAt(0)) >>> 0, 11)
  const digit = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return String((seed >>> 16) % 10)
  }
  const accountNumber = "90" + Array.from({ length: 10 }, digit).join("")
  const body = "99" + Array.from({ length: 6 }, digit).join("")
  return { accountNumber, routingNumber: body + String((abaDigit(body) + 5) % 10), bank: "NEON BANK" }
}

/** The check digit that would make an 8-digit `body` a valid ABA routing number (weights 3, 7, 1). */
export function abaDigit(body: string) {
  const w = [3, 7, 1, 3, 7, 1, 3, 7]
  const sum = [...body].reduce((s, ch, i) => s + Number(ch) * w[i]!, 0)
  return (10 - (sum % 10)) % 10
}

export const passesAba = (routing: string) => routing.length === 9 && abaDigit(routing.slice(0, 8)) === Number(routing[8])

/** How much a top-up by bank transfer brings in the prototype, and how long it «takes». */
export const PROTOTYPE_TRANSFER = { amount: 500_00, seconds: 3 }

export function move(account: Account, action: MoneyAction): MoveResult {
  if (action.type === "open") {
    if (account.status === "open") return refuse("open", "The account is already open.")
    return { ok: true, account: { ...account, status: "open", openedAt: action.at, card: issueCard(account.id, action.at) } }
  }
  if (account.status !== "open") return refuse("locked", "Verify your identity to use your account.")

  if ("id" in action && (account.ledger.some((t) => t.id === action.id) || account.requests.some((r) => r.id === action.id)))
    return refuse("duplicate", "This was already done.")

  const record = (t: Omit<Transaction, "fee" | "comment" | "failure"> & Partial<Transaction>): MoveResult => {
    const transaction: Transaction = { fee: 0, comment: "", failure: "", ...t }
    // Monitoring: the rules judge it against the account before it; a hit joins the rule's review or opens one.
    const reviews = joinReviews(account.reviews, transaction, rulesHit(account, transaction))
    return { ok: true, account: { ...account, ledger: [...account.ledger, transaction], reviews }, transaction }
  }
  const withCard = (change: Partial<Card>): MoveResult =>
    account.card ? { ok: true, account: { ...account, card: { ...account.card, ...change } } } : refuse("no-card", "There is no card on this account.")

  // A restricted account still receives and adds money; it does not send, ask or pay by card.
  const RESTRICTED = "Your account is restricted while we review recent activity."
  if (account.restriction && (action.type === "send" || action.type === "request" || action.type === "request-pay")) return refuse("restricted", RESTRICTED)

  switch (action.type) {
    case "top-up": {
      const problem = amountProblem(action.amount)
      if (problem) return refuse("amount", problem)
      if (action.amount > account.limits.topUp) return refuse("top-up-limit", `One top-up is at most ${formatMoney(account.limits.topUp)}.`)
      return record({ id: action.id, at: action.at, kind: "top-up", amount: action.amount, status: "completed", party: OWN_BANK })
    }
    case "send": {
      const problem = amountProblem(action.amount)
      if (problem) return refuse("amount", problem)
      const to = findPerson(action.to)
      if (!to) return refuse("unknown-recipient", "There is no NEON BANK customer with these details.")
      if (to.email === account.owner) return refuse("self", "You cannot send money to yourself.")
      if (action.comment.length > COMMENT_MAX) return refuse("comment", `A comment is at most ${COMMENT_MAX} characters.`)
      if (action.amount + TRANSFER_FEE > balance(account)) return refuse("balance", `You have ${formatMoney(balance(account))}. Add money or send less.`)
      if (action.amount > account.limits.perTransfer) return refuse("per-transfer", `One transfer is at most ${formatMoney(account.limits.perTransfer)}.`)
      const left = account.limits.perDay - sentOn(account, action.at)
      if (action.amount > left) return refuse("per-day", `You can send ${formatMoney(Math.max(0, left))} more today.`)
      return record({ id: action.id, at: action.at, kind: "sent", amount: action.amount, fee: TRANSFER_FEE, status: "completed", party: to, comment: action.comment.trim() })
    }
    case "receive": {
      const problem = amountProblem(action.amount)
      if (problem) return refuse("amount", problem)
      const from = findPerson(action.from)
      if (!from) return refuse("unknown-recipient", "There is no NEON BANK customer with these details.")
      return record({ id: action.id, at: action.at, kind: "received", amount: action.amount, status: "completed", party: from as Person, comment: action.comment.trim() })
    }
    case "card-payment": {
      const card = account.card
      if (!card) return refuse("no-card", "There is no card on this account.")
      const problem = amountProblem(action.amount)
      if (problem) return refuse("amount", problem)
      // A card payment is the shop's request: a refused one is kept as failed, so the client sees the attempt.
      const failure = account.restriction
        ? "Your account is restricted."
        : card.frozen
        ? "Your card is frozen."
        : cardSpentIn(account, action.at) + action.amount > card.monthlyLimit
          ? "Over your card's monthly limit."
          : action.amount > balance(account)
            ? "Not enough money."
            : ""
      return record({ id: action.id, at: action.at, kind: "card", amount: action.amount, status: failure ? "failed" : "completed", party: action.merchant, failure })
    }
    case "freeze":
      if (account.card?.frozen) return refuse("frozen", "The card is already frozen.")
      return withCard({ frozen: true })
    case "unfreeze":
      if (account.card && !account.card.frozen) return refuse("not-frozen", "The card is not frozen.")
      return withCard({ frozen: false })
    case "set-limit": {
      const { monthlyLimit: l } = action
      if (!Number.isInteger(l) || l % 100 !== 0 || l < CARD_LIMIT.min || l > CARD_LIMIT.max)
        return refuse("card-limit", `Choose whole dollars from ${formatMoney(CARD_LIMIT.min)} to ${formatMoney(CARD_LIMIT.max)}.`)
      return withCard({ monthlyLimit: l })
    }
    case "request":
    case "request-in": {
      const problem = amountProblem(action.amount)
      if (problem) return refuse("amount", problem)
      const from = findPerson(action.from)
      if (!from) return refuse("unknown-recipient", "There is no NEON BANK customer with these details.")
      if (from.email === account.owner) return refuse("self", action.type === "request" ? "You cannot ask yourself for money." : "You cannot be asked by yourself.")
      if (action.note.length > COMMENT_MAX) return refuse("comment", `A note is at most ${COMMENT_MAX} characters.`)
      if (action.amount > account.limits.perTransfer) return refuse("per-transfer", `One request is at most ${formatMoney(account.limits.perTransfer)}.`)
      const request: MoneyRequest = { id: action.id, at: action.at, direction: action.type === "request" ? "out" : "in", from: from.id, amount: action.amount, note: action.note.trim(), status: "waiting", settledAt: null, paidBy: null }
      return { ok: true, account: { ...account, requests: [...account.requests, request] } }
    }
    case "request-paid":
    case "request-cancel":
    case "request-pay":
    case "request-decline": {
      const asked = account.requests.find((r) => r.id === action.request)
      if (!asked) return refuse("no-request", "There is no such request.")
      // Each side settles only its own kind: the client pays or declines what they are asked, cancels what they asked.
      const mine = action.type === "request-paid" || action.type === "request-cancel"
      if ((asked.direction === "out") !== mine) return refuse("no-request", "There is no such request.")
      if (asked.status !== "waiting") return refuse("settled", `This request is already ${asked.status}.`)
      const status = { "request-paid": "paid", "request-pay": "paid", "request-cancel": "cancelled", "request-decline": "declined" }[action.type] as MoneyRequest["status"]
      const paidBy = "id" in action ? action.id : null
      const requests = account.requests.map((r) => (r.id === asked.id ? { ...r, status, settledAt: action.at, paidBy } : r))
      if (action.type === "request-cancel" || action.type === "request-decline") return { ok: true, account: { ...account, requests } }
      // Paying goes through `send` with every check a transfer has; being paid through `receive`.
      return action.type === "request-pay"
        ? move({ ...account, requests }, { type: "send", id: action.id, at: action.at, amount: asked.amount, to: asked.from, comment: asked.note })
        : move({ ...account, requests }, { type: "receive", id: action.id, at: action.at, amount: asked.amount, from: asked.from, comment: asked.note })
    }
    case "review-clear":
    case "review-ask":
    case "review-restrict":
    case "review-lift":
    case "review-answer":
    case "review-appeal": {
      const r = account.reviews.find((x) => x.id === action.review)
      if (!r) return refuse("no-review", "There is no such review.")
      // Which step may follow which: the bank decides on an open or answered review; the client answers an asked one;
      // only a restriction is lifted, or kept (restricted again) when a new payment joined it.
      const allowed: Record<typeof action.type, ReviewStatus[]> = {
        "review-clear": ["open", "answered"],
        "review-ask": ["open", "answered"],
        "review-restrict": restrictedWithNews(r) ? ["restricted"] : ["open", "answered"],
        "review-lift": ["restricted"],
        "review-answer": ["asked"],
        "review-appeal": restrictedWithNews(r) ? [] : ["restricted"],
      }
      if (!allowed[action.type].includes(r.status)) return refuse("review-state", `This review is ${r.status}: it cannot be ${action.type.replace("review-", "")}ed now.`)
      if (action.type === "review-appeal") {
        const note = action.note.trim()
        if (note === "") return refuse("note", "Tell us why we should look again.")
        if (note.length > COMMENT_MAX) return refuse("comment", `A note is at most ${COMMENT_MAX} characters.`)
        const appealed: Review = { ...r, history: [...r.history, { type: "appeal", at: action.at, note }] }
        return { ok: true, account: { ...account, reviews: account.reviews.map((x) => (x.id === r.id ? appealed : x)) } }
      }
      if (action.type === "review-answer") {
        const { answer } = action
        if (!answer.proof.name || answer.proof.bytes <= 0) return refuse("answer", "Attach a document that shows where the money came from.")
        if (answer.note.length > COMMENT_MAX) return refuse("comment", `A note is at most ${COMMENT_MAX} characters.`)
        const answered: Review = { ...r, status: "answered", answer: { ...answer, note: answer.note.trim() }, history: [...r.history, { type: "answer", at: action.at }] }
        return { ok: true, account: { ...account, reviews: account.reviews.map((x) => (x.id === r.id ? answered : x)) } }
      }
      if (!(action.by?.id && action.by.name)) return refuse("note", "A decision names the operator who made it.")
      // Restricting and lifting change what the client may do: they say why, for the next operator.
      if ((action.type === "review-restrict" || action.type === "review-lift") && action.note.trim() === "") return refuse("note", "Say why in the internal note.")
      const status: ReviewStatus = { "review-clear": "cleared", "review-ask": "asked", "review-restrict": "restricted", "review-lift": "cleared" }[action.type] as ReviewStatus
      const step = { type: action.type.replace("review-", "") as "clear" | "ask" | "restrict" | "lift", at: action.at, by: action.by, note: action.note.trim() }
      const reviews = account.reviews.map((x) => (x.id === r.id ? { ...x, status, history: [...x.history, step] } : x))
      const restriction =
        action.type === "review-restrict" ? { at: action.at, review: r.id }
        : action.type === "review-lift" && reviews.every((x) => x.status !== "restricted") ? null
        : account.restriction
      return { ok: true, account: { ...account, reviews, restriction } }
    }
  }
}

/** The people this account has sent to or received from, newest first, each with the last transaction between them. */
export function recentPeople(account: Account) {
  const seen = new Map<string, Transaction>()
  for (const t of [...account.ledger].reverse()) {
    if (t.party.kind === "person" && (t.kind === "sent" || t.kind === "received") && !seen.has(t.party.id)) seen.set(t.party.id, t)
  }
  return [...seen.values()]
}

/** The last completed transfer to or from one person, or undefined. */
export const lastWith = (account: Account, personId: string) =>
  [...account.ledger].reverse().find((t) => t.party.kind === "person" && t.party.id === personId && t.status === "completed")

/** What was spent in a calendar month (UTC, as the limits count it), by what it went on. */
export type SpendingLine = { category: string; amount: Cents; count: number }

/** The month of a moment: «2026-11». */
export const monthOf = (at: Moment) => at.slice(0, 7)

/**
 * Money out in a month, completed only: card payments by the shop's trade, transfers to people as one line. Failed
 * payments and money in do not count. Largest first.
 */
export function spendingIn(account: Account, month: string) {
  const lines = new Map<string, SpendingLine>()
  for (const t of account.ledger) {
    if (t.status !== "completed" || monthOf(t.at) !== month) continue
    if (t.kind !== "card" && t.kind !== "sent") continue
    const category = t.kind === "sent" ? "Transfers to people" : t.party.kind === "merchant" ? t.party.category : "Other"
    const line = lines.get(category) ?? { category, amount: 0, count: 0 }
    lines.set(category, { category, amount: line.amount + t.amount + t.fee, count: line.count + 1 })
  }
  const list = [...lines.values()].sort((a, b) => b.amount - a.amount)
  return { lines: list, total: list.reduce((s, l) => s + l.amount, 0) }
}

/** The months with any transaction, newest first. */
export const monthsWithActivity = (account: Account) => [...new Set(account.ledger.map((t) => monthOf(t.at)))].sort().reverse()
