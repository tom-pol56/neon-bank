/*
 * Alerts: the bank's reviews of transactions, with the client they belong to. Pure: rows from the
 * accounts and the applications; the screens draw them. One row per case: a review holds every payment that
 * tripped its rule on that account; the row shows the newest.
 */
import { casePayments, formatMoney, needsDecision, restrictedWithNews, waitingAppeal, partyName, RULES, type Account, type Application, type Review, type ReviewStatus, type Transaction } from "@neon/case"

export type AlertRow = { review: Review; account: Account; application: Application | undefined; transaction: Transaction | undefined; payments: Transaction[]; name: string }

export const REVIEW_STATUS: Record<ReviewStatus, { label: string; tone: "info" | "warning" | "success" | "error" }> = {
  open: { label: "Needs a decision", tone: "warning" },
  answered: { label: "Client answered", tone: "info" },
  asked: { label: "Waiting for the client", tone: "info" },
  restricted: { label: "Account restricted", tone: "error" },
  cleared: { label: "Cleared", tone: "success" },
}

/** A case's state as a badge: a restricted one with a new payment says so, since it waits for a decision again. */
export const statusOf = (r: Review) => (waitingAppeal(r) ? { label: "Restricted, client asks for review", tone: "error" as const } : restrictedWithNews(r) ? { label: "Restricted, new payment", tone: "error" as const } : REVIEW_STATUS[r.status])

/** «2 payments» under the newest one, when the case holds more than one. */
export const paymentsCount = (row: AlertRow) => (row.payments.length > 1 ? `${row.payments.length} payments` : "")

const clientName = (a: Application | undefined, owner: string) => (a ? [a.personal.firstName, a.personal.lastName].filter(Boolean).join(" ") : owner)

/** Every case, the ones needing a decision first, then by the newest payment. */
export function alertRows(accounts: Account[], applications: Application[]): AlertRow[] {
  const rows = accounts.flatMap((account) => {
    const application = applications.find((a) => a.email === account.owner && a.status === "verified")
    return account.reviews.map((review) => {
      const payments = casePayments(account, review)
      return { review, account, application, payments, transaction: payments.at(-1), name: clientName(application, account.owner) }
    })
  })
  return rows.sort((a, b) => Number(needsDecision(b.review)) - Number(needsDecision(a.review)) || b.review.last.localeCompare(a.review.last))
}

/** «$12,345.67 from Alexandria Montgomery-Vasquez de la Cruz». */
export function whatHappened(t: Transaction | undefined) {
  if (!t) return "—"
  return `${formatMoney(t.amount)} ${t.kind === "received" ? "from" : "to"} ${partyName(t.party)}`
}

export const ruleLabel = (r: Review) => RULES[r.rule].label
export const alertLink = (r: Review) => `?alert=${r.id}`
