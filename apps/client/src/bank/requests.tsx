/*
 * Requests on Home, both ways, the ones that need the client first:
 *   - asked of the client («Priya Raman asks you · Your half of the taxi»): Pay opens a sheet that says to whom, how
 *     much, the balance after and that it cannot be undone; Pay sends through every check of a transfer, Decline
 *     says no. The model's own words when it cannot be paid (the balance, the limits).
 *   - asked by the client («Requested · Half of the dinner»): Cancel, at once.
 * Every change through the model; news as a toast. Paying asks the prototype's server, as Send does.
 */
import { useState } from "react"
import { balance, findPerson, formatMoney, move, partyName, TRANSFER_FEE, type Account, type MoneyRequest } from "@neon/case"
import { Alert } from "@neon/ui/components/alert"
import { Avatar } from "@neon/ui/components/avatar"
import { Button } from "@neon/ui/components/button"
import { Card, CardContent } from "@neon/ui/components/card"
import { DetailList } from "@neon/ui/components/detail-list"
import { List, ListRow } from "@neon/ui/components/list-row"
import { Sheet } from "@neon/ui/components/sheet"
import { useToast } from "@neon/ui/components/toast"
import { markOf } from "@/bank/words"
import { newPaymentId } from "@/ids"
import { usePhoneScreen } from "@/phone"
import { useSending } from "@/prototype"

function PayRequest({ request, account, onAccount, onClose }: { request: MoneyRequest; account: Account; onAccount: (a: Account) => void; onClose: () => void }) {
  const toast = useToast()
  const container = usePhoneScreen()
  const { sending, error, setError, ask } = useSending({
    error: "We could not pay the request. Nothing left your account: try again.",
    noResponse: "We could not confirm the payment. Try again: it will not be paid twice.",
  })
  const [id] = useState(newPaymentId)
  const who = findPerson(request.from)!
  const name = partyName(who)
  const amount = formatMoney(request.amount)
  // Tried on the model first: a request one cannot pay says why before any press.
  const trial = move(account, { type: "request-pay", id: "TRIAL", request: request.id, at: new Date().toISOString() })
  const blocked = trial.ok ? "" : trial.error

  async function pay() {
    if (blocked || !(await ask())) return
    const result = move(account, { type: "request-pay", id, request: request.id, at: new Date().toISOString() })
    if (!result.ok) return setError(result.error)
    onAccount(result.account)
    toast.add({ type: "success", title: `Paid ${name}`, description: `${amount} for «${request.note || "the request"}».` })
    onClose()
  }
  function decline() {
    const result = move(account, { type: "request-decline", request: request.id, at: new Date().toISOString() })
    if (!result.ok) return setError(result.error)
    onAccount(result.account)
    toast.add({ type: "info", title: "Request declined", description: `${name} will see that you declined.` })
    onClose()
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => { if (!open && !sending) onClose() }}
      container={container}
      title={`Pay ${amount} to ${name}?`}
      description="It arrives instantly. A payment cannot be cancelled."
      actions={
        <>
          <Button block disabled={Boolean(blocked)} loading={sending} onClick={pay}>{error ? "Try Again" : `Pay ${amount}`}</Button>
          <Button block variant="secondary" disabled={sending} onClick={decline}>Decline Request</Button>
        </>
      }
    >
      <Card variant="outlined">
        <CardContent>
          <DetailList
            items={[
              ["To", name],
              ["For", request.note || "—"],
              ["Amount", amount],
              ["Fee", formatMoney(TRANSFER_FEE)],
              ["Balance after", formatMoney(balance(account) - request.amount - TRANSFER_FEE)],
            ]}
          />
        </CardContent>
      </Card>
      {blocked && <Alert tone="warning" role="alert">{blocked}</Alert>}
      {error && <Alert tone="error" role="alert">{error}</Alert>}
    </Sheet>
  )
}

export function Requests({ account, hidden, onAccount }: { account: Account; hidden: boolean; onAccount: (a: Account) => void }) {
  const toast = useToast()
  const [paying, setPaying] = useState<MoneyRequest | null>(null)
  const waiting = account.requests.filter((r) => r.status === "waiting")
  // The ones asked of the client first: they wait for the client; then the client's own, newest first.
  const rows = [...waiting.filter((r) => r.direction === "in").reverse(), ...waiting.filter((r) => r.direction === "out").reverse()]
  if (rows.length === 0) return null

  function cancel(r: MoneyRequest) {
    const result = move(account, { type: "request-cancel", request: r.id, at: new Date().toISOString() })
    if (!result.ok) return
    onAccount(result.account)
    toast.add({ type: "info", title: "Request cancelled", description: `${partyName(findPerson(r.from)!)} will not be asked any more.` })
  }

  return (
    <>
      <List aria-label="Requests waiting">
        {rows.map((r) => {
          const who = findPerson(r.from)!
          const name = partyName(who)
          const incoming = r.direction === "in"
          return (
            <ListRow
              key={r.id}
              lead={<Avatar {...markOf(who)} />}
              title={name}
              detail={`${incoming ? "Asks you" : "Requested"}${r.note ? ` · ${r.note}` : ""}`}
              detailLines={2}
              // The amount over its button, not beside it: the note gets the width, on two lines.
              action={
                <span data-density="s" className="flex flex-col items-end gap-1">
                  <span className={`text-base font-semibold tabular-nums ${incoming ? "text-fg-primary" : "text-fg-secondary"}`}>{hidden ? "•••" : formatMoney(r.amount)}</span>
                  {incoming ? (
                    <Button aria-label={`Pay ${name}`} onClick={() => setPaying(r)}>Pay</Button>
                  ) : (
                    <Button variant="tonal" aria-label={`Cancel the request to ${name}`} onClick={() => cancel(r)}>Cancel</Button>
                  )}
                </span>
              }
            />
          )
        })}
      </List>
      {paying && <PayRequest request={paying} account={account} onAccount={onAccount} onClose={() => setPaying(null)} />}
    </>
  )
}
