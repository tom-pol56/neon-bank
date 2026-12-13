/*
 * The amount and a note, then a sheet that says exactly what will happen. Send and Request are the same step with other
 * words and another action of the model.
 *   - A wrong amount says why while it is typed, in the model's own words: the action is tried without being kept.
 *   - One payment, one id: made when it is first sent, kept through Try Again, so the bank takes it only once. A new
 *     amount or note is a new payment.
 */
import { useRef, useState, type ReactNode } from "react"
import {
  balance, canSend, COMMENT_MAX, formatMoney, lastWith, move, parseAmount, partyName, TRANSFER_FEE,
  type Account, type Cents, type MoneyAction, type MoneyRequest, type Person, type Transaction,
} from "@neon/case"
import { Alert } from "@neon/ui/components/alert"
import { AmountInput } from "@neon/ui/components/amount-input"
import { Avatar } from "@neon/ui/components/avatar"
import { Button } from "@neon/ui/components/button"
import { Card, CardContent } from "@neon/ui/components/card"
import { DetailList, type Detail } from "@neon/ui/components/detail-list"
import { Field, FieldDescription } from "@neon/ui/components/field"
import { CommentIcon } from "@neon/ui/components/icons"
import { Input } from "@neon/ui/components/input"
import { Sheet } from "@neon/ui/components/sheet"
import { Star, type Favourites } from "@/bank/send/recipient"
import { dayLabel, markOf } from "@/bank/words"
import { newPaymentId } from "@/ids"
import { usePhoneScreen } from "@/phone"
import { useAutofill, useSending } from "@/prototype"
import { Screen } from "@/screen"

type Given = { id: string; at: string; amount: Cents; note: string }
type Moved = Extract<ReturnType<typeof move>, { ok: true }>

type AmountStepProps = Favourites & {
  account: Account
  person: Person
  onBack: () => void
  /** The bar's title, the name of the person's block, the button's verb. */
  title: string
  who: string
  verb: "Send" | "Request"
  amountLabel: string
  amountHint?: string
  noteLabel: string
  /** What Fill This Screen types. */
  example: { amount: string; note: string }
  /** The model's action for what was typed. */
  action: (given: Given) => MoneyAction
  /** The sheet: its question, what to know before, and the rows. */
  question: (amount: string) => string
  warning: string
  rows: (amount: Cents, note: string) => Detail[]
  failure: { error: string; noResponse: string }
  onMoved: (moved: Moved) => void
  /** Lines under the person's name, above the amount and under it. */
  aboutPerson?: ReactNode
  before?: ReactNode
  under?: ReactNode
}

function AmountStep({ account, person, onBack, favourites, onFavourite, title, who, verb, action, example, failure, onMoved, ...words }: AmountStepProps) {
  const container = usePhoneScreen()
  const { sending, error, setError, ask } = useSending(failure)
  const [typed, setTyped] = useState("")
  const [note, setNote] = useState("")
  const [confirming, setConfirming] = useState(false)
  const id = useRef<string | null>(null)
  const change = (set: (text: string) => void) => (text: string) => {
    id.current = null
    set(text)
  }
  useAutofill(() => {
    change(setTyped)(example.amount)
    change(setNote)(example.note)
  })

  const parsed = parseAmount(typed)
  const amount = parsed.ok ? parsed.cents : 0
  const tried = parsed.ok ? move(account, action({ id: "TRIAL", at: new Date().toISOString(), amount, note: "" })) : null
  const wrong = !parsed.ok ? ("empty" in parsed ? "" : parsed.error) : tried && !tried.ok ? tried.error : ""
  const ready = amount > 0 && !wrong
  const open = () => {
    setError("")
    setConfirming(true)
  }

  async function send() {
    if (!ready) return
    id.current ??= newPaymentId()
    if (!(await ask())) return
    const moved = move(account, action({ id: id.current, at: new Date().toISOString(), amount, note }))
    if (!moved.ok) return setError(moved.error)
    setConfirming(false)
    onMoved(moved)
  }

  return (
    <Screen onBack={onBack} barTitle={title} actions={<Button block disabled={!ready} onClick={open}>{verb}</Button>}>
      <Card variant="glass" as="section" aria-label={who}>
        <CardContent className="flex items-center gap-3">
          <Avatar size="lg" {...markOf(person)} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="line-clamp-2 text-base font-semibold wrap-anywhere">{partyName(person)}</span>
            <span className="truncate text-sm text-fg-secondary">{person.name ? person.email : `Card ending ${person.cardEnd}`}</span>
            {words.aboutPerson && <span className="text-sm text-fg-secondary">{words.aboutPerson}</span>}
          </div>
          <Star person={person} favourites={favourites} onFavourite={onFavourite} />
        </CardContent>
      </Card>
      {words.before}
      <div className="flex flex-col items-center gap-2 py-6">
        <AmountInput id="amount" label={words.amountLabel} value={typed} onChange={change(setTyped)} error={wrong} hint={words.amountHint} autoFocus onEnter={() => ready && open()} />
        {words.under && <p className="text-base text-fg-secondary">{words.under}</p>}
      </div>
      <Field>
        <Input id="comment" icon={<CommentIcon />} placeholder={words.noteLabel} value={note} maxLength={COMMENT_MAX} autoComplete="off" onChange={(e) => change(setNote)(e.target.value)} />
        {note.length > COMMENT_MAX - 20 && <FieldDescription>{COMMENT_MAX - note.length} characters left</FieldDescription>}
      </Field>
      <Sheet
        open={confirming}
        onOpenChange={(next) => { if (!next && !sending) setConfirming(false) }}
        container={container}
        title={words.question(formatMoney(amount))}
        description={words.warning}
        actions={
          <>
            <Button block loading={sending} onClick={send}>{error ? "Try Again" : `${verb} ${formatMoney(amount)}`}</Button>
            <Button block variant="secondary" disabled={sending} onClick={() => setConfirming(false)}>Cancel</Button>
          </>
        }
      >
        <Card variant="outlined">
          <CardContent>
            <DetailList items={words.rows(amount, note.trim())} />
          </CardContent>
        </Card>
        {error && <Alert tone="error" role="alert">{error}</Alert>}
      </Sheet>
    </Screen>
  )
}

type Common = Favourites & { account: Account; person: Person; onBack: () => void }

export function SendMoney({ onSent, onAddMoney, ...common }: Common & { onSent: (account: Account, t: Transaction) => void; onAddMoney: () => void }) {
  const { account, person } = common
  const name = partyName(person)
  const most = canSend(account, new Date().toISOString())
  const last = lastWith(account, person.id)
  return (
    <AmountStep
      {...common}
      title="Send Money"
      who="Recipient"
      verb="Send"
      aboutPerson={last ? `Last transfer: ${dayLabel(last.at)}` : "No transfers yet"}
      before={
        balance(account) === 0 && (
          // Nothing to send yet: said before any typing, with the way to fix it.
          <Alert tone="info" title="Your balance is $0.00" action={<Button variant="action" onClick={onAddMoney}>Add Money</Button>}>
            Add money to your account first.
          </Alert>
        )
      }
      amountLabel={`Amount to send to ${name}, in dollars`}
      amountHint={most > 0 ? `You can send up to ${formatMoney(most)}` : undefined}
      under={`Transfer fee: ${formatMoney(TRANSFER_FEE)}`}
      noteLabel="Add a comment"
      example={{ amount: "200.00", note: "Thanks!" }}
      action={({ id, at, amount, note }) => ({ type: "send", id, at, amount, to: person.id, comment: note })}
      question={(amount) => `Send ${amount} to ${name}?`}
      warning="It arrives instantly. A transfer cannot be cancelled."
      rows={(amount, note) => [
        ["To", name],
        ["Amount", formatMoney(amount)],
        ["Fee", formatMoney(TRANSFER_FEE)],
        ["Balance after", formatMoney(balance(account) - amount - TRANSFER_FEE)],
        ...(note ? [["Comment", note] as Detail] : []),
      ]}
      failure={{
        error: "We could not send the money. Nothing left your account: try again.",
        noResponse: "We could not confirm the transfer. Try again: it will not be sent twice.",
      }}
      onMoved={({ account: next, transaction }) => {
        if (!transaction) throw new Error("The model sent money without a transaction")
        onSent(next, transaction)
      }}
    />
  )
}

export function RequestMoney({ onRequested, ...common }: Common & { onRequested: (account: Account, request: MoneyRequest) => void }) {
  const { account, person } = common
  const name = partyName(person)
  return (
    <AmountStep
      {...common}
      title="Request Money"
      who="From"
      verb="Request"
      amountLabel={`Amount to ask ${name} for, in dollars`}
      amountHint={`Up to ${formatMoney(account.limits.perTransfer)}`}
      noteLabel="What is it for?"
      example={{ amount: "25.00", note: "Concert tickets" }}
      action={({ id, at, amount, note }) => ({ type: "request", id, at, amount, from: person.id, note })}
      question={(amount) => `Request ${amount} from ${name}?`}
      warning={`${name} can pay it in one tap. You can cancel it until then.`}
      rows={(amount, note) => [["From", name], ["Amount", formatMoney(amount)], ...(note ? [["Note", note] as Detail] : [])]}
      failure={{
        error: "We could not send the request. Try again.",
        noResponse: "We could not confirm the request. Try again: it will not be sent twice.",
      }}
      onMoved={({ account: next }) => onRequested(next, next.requests.at(-1)!)}
    />
  )
}
