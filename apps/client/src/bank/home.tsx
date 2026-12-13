/*
 * The bank's Home: the greeting, the card (it opens the Card tab; an eye hides the balance), three verbs (Add Money,
 * Send, Request), the requests still waiting and the last transactions, See All.
 * The same screen before and after verification: until the application is verified the account is locked, the card is
 * not issued, the actions are disabled and the row says why, and the status of the application stands above the history
 * with its button.
 */
import { appealWaiting, balance, clientReads, formatMoney, mayAppeal, openRequest, type Account, type Application, type Review, type Transaction } from "@neon/case"
import { ActionTile } from "@neon/ui/components/action-tile"
import { Avatar } from "@neon/ui/components/avatar"
import { Badge } from "@neon/ui/components/badge"
import { BankCard } from "@neon/ui/components/bank-card"
import { Button } from "@neon/ui/components/button"
import { Card, CardContent, CardTitle } from "@neon/ui/components/card"
import { EmptyState } from "@neon/ui/components/empty-state"
import { ChevronRightIcon, RequestIcon, SendIcon, WalletIcon } from "@neon/ui/components/icons"
import { StatusMark } from "@neon/ui/components/status-mark"
import { Requests } from "@/bank/requests"
import { ReviewNotices } from "@/bank/reviews"
import { TransactionList } from "@/bank/transactions"
import { ASKED_WORDS } from "@/kyc/summary"
import { Screen } from "@/screen"

const STATUS = {
  "not-started": { badge: "Not verified", tone: "warning", text: "About 5 minutes: an ID, a selfie and your address." },
  "in-review": { badge: "In review", tone: "info", text: "We are checking your details. Your account opens once you are verified." },
  "need-info": { badge: "Action needed", tone: "warning", text: "" },
  rejected: { badge: "Not verified", tone: "error", text: "" },
} as const

/** The application's status while the account is locked, with what to do next. */
export function StatusCard({ application, onContinue, onSendAgain, onAppeal }: { application: Application | null; onContinue: () => void; onSendAgain: () => void; onAppeal?: () => void }) {
  const status = application?.status ?? "not-started"
  if (status === "verified") return null
  const answer = STATUS[status]
  const request = application ? openRequest(application) : null
  const last = application?.history.at(-1)
  // Only the preset's words reach the client: never the operator's note, never the label a suspicion has inside.
  const reads =
    request?.type === "request-info"
      ? clientReads({ request: request.reasons.map((r) => r.preset) })
      : status === "rejected"
        ? (() => { const r = application?.history.findLast((e) => e.type === "reject"); return r?.type === "reject" ? clientReads({ reject: r.reason.preset }) : [] })()
        : []
  return (
    <Card as="section" variant="glass" aria-label="Account status">
      <CardContent className="flex items-center justify-between gap-2">
        <CardTitle as="h2">Account status</CardTitle>
        <Badge variant={answer.tone}>{answer.badge}</Badge>
      </CardContent>
      <CardContent className="flex flex-col gap-3 text-sm text-fg-secondary">
        {answer.text && <p>{answer.text}</p>}
        {reads.map((text) => (
          <p key={text} className="text-fg-primary">{text}</p>
        ))}
        {request?.type === "request-info" && (
          <div className="flex flex-col gap-2">
            <p>Please send again:</p>
            <ul className="flex flex-col gap-1.5">
              {request.blocks.map((b) => (
                <li key={b} className="flex items-start gap-2 text-fg-primary">
                  <StatusMark status="pending" className="mt-0.5" />
                  {ASKED_WORDS[b]}
                </li>
              ))}
            </ul>
          </div>
        )}
        {application && appealWaiting(application) && <p className="text-fg-primary">We have your request and will answer here within a working day.</p>}
        {last?.type === "keep-rejected" && <p className="text-fg-primary">We looked at your application again. The decision stands.</p>}
        {application && mayAppeal(application) && <p>If you think this is a mistake, ask us to look again.</p>}
      </CardContent>
      {application && mayAppeal(application) && onAppeal && (
        <CardContent>
          <Button block variant="secondary" onClick={onAppeal}>Contact Support</Button>
        </CardContent>
      )}
      {status === "not-started" && (
        <CardContent>
          <Button block onClick={onContinue}>Continue Verification</Button>
        </CardContent>
      )}
      {status === "need-info" && (
        <CardContent>
          <Button block onClick={onSendAgain}>Send Again</Button>
        </CardContent>
      )}
    </Card>
  )
}

export function BankHome({ name, seed, account, application, hidden, onToggleHidden, onContinue, onSendAgain, onAppealApplication, onAddMoney, onSend, onRequest, onAccount, onAnswerReview, onAppealReview, onHistory, onCard, onOpen }: {
  name: string
  /** The client's picture, when they chose one in Profile; without it, the initial. */
  seed?: string
  account: Account
  application: Application | null
  /** The balance and the amounts as dots (the eye on the card). */
  hidden: boolean
  onToggleHidden: () => void
  onContinue: () => void
  onSendAgain: () => void
  /** A rejected application: ask the bank to look again. */
  onAppealApplication: () => void
  onAddMoney: () => void
  onSend: () => void
  onRequest: () => void
  /** Requests are paid, declined and cancelled on Home, through the model. */
  onAccount: (a: Account) => void
  /** The bank asks where money came from: the answer's screen. */
  onAnswerReview: (r: Review) => void
  /** A restricted account: ask support to look again. */
  onAppealReview: (r: Review) => void
  onHistory: () => void
  onCard: () => void
  onOpen: (t: Transaction) => void
}) {
  const open = account.status === "open"
  // The bank restricted the account from a review: money still comes in, nothing goes out.
  const restricted = Boolean(account.restriction)
  const waiting = account.requests.filter((r) => r.status === "waiting").reverse()
  // Four rows at most, requests first: the last ends above the bottom bar on a 844 high screen.
  const recent = account.ledger.slice(-Math.max(1, 4 - waiting.length))
  return (
    <Screen
      tight
      lead={
        <div className="flex items-center gap-3">
          <Avatar size="lg" seed={seed} initials={(name[0] ?? "").toUpperCase() || "•"} />
          <div className="flex flex-col">
            {/* The greeting is the screen's title; the mockups' larger line under it is a line, not the title. */}
            <h1 tabIndex={-1} className="text-base text-fg-secondary outline-none">{name ? `Hello, ${name}` : "Hello"}</h1>
            <p className="text-xl font-semibold">Nice to see you!</p>
          </div>
        </div>
      }
    >
      <BankCard
        number={account.card?.number ?? null}
        balance={formatMoney(balance(account))}
        expires={account.card?.expires}
        frozen={account.card?.frozen}
        note={open ? undefined : "After verification"}
        onOpen={open ? onCard : undefined}
        balanceHidden={hidden}
        onToggleBalance={onToggleHidden}
      />
      {/* Verbs only: what one does. The card and the history are places, reached from the card and «See All». */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-around">
          <ActionTile tone="add" label="Add Money" icon={<WalletIcon />} disabled={!open} onClick={onAddMoney} />
          <ActionTile tone="send" label="Send" icon={<SendIcon />} disabled={!open || restricted} onClick={onSend} />
          <ActionTile tone="request" label="Request" icon={<RequestIcon />} disabled={!open || restricted} onClick={onRequest} />
        </div>
        {!open && <p className="text-center text-sm text-fg-secondary">Verify your identity to add, send and request money</p>}
        {restricted && <p className="text-center text-sm text-fg-secondary">Sending and requests are paused while we review your account</p>}
      </div>
      <StatusCard application={application} onContinue={onContinue} onSendAgain={onSendAgain} onAppeal={onAppealApplication} />
      <ReviewNotices account={account} onAnswer={onAnswerReview} onAppeal={onAppealReview} />
      <Card variant="glass" as="section" aria-labelledby="history-title" className="gap-2">
        <CardContent className="flex items-center justify-between gap-2">
          <CardTitle as="h2" id="history-title" className="text-lg">History</CardTitle>
          {open && account.ledger.length > 0 && (
            <span data-density="s">
              <Button variant="tonal" onClick={onHistory}>See All<ChevronRightIcon /></Button>
            </span>
          )}
        </CardContent>
        <CardContent className="flex flex-col">
          <Requests account={account} hidden={hidden} onAccount={onAccount} />
          {recent.length > 0 ? (
            <TransactionList items={[...recent].reverse()} onOpen={onOpen} dated hidden={hidden} />
          ) : (
            waiting.length === 0 && (
              <EmptyState title="No activity yet" className="py-4" actions={open ? <Button onClick={onAddMoney}>Add Money</Button> : undefined}>
                {open ? "Add money from your account at another bank to get started." : "Your payments will show here once you are verified."}
              </EmptyState>
            )
          )}
        </CardContent>
      </Card>
    </Screen>
  )
}
