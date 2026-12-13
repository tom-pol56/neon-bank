/*
 * Add Money: how a new account is really topped up, by a bank transfer from the client's own account
 * at another bank. The screen gives this account's details to copy, and says it is waiting.
 * The prototype's convention: the transfer arrives by itself a few seconds after the details
 * are shown ($500.00 from «Example Bank»), so whoever clicks through never meets a dead end; Fill This Screen makes
 * it arrive at once. It arrives through the model, once per visit: the id is made when the screen opens.
 * The details load through the prototype's server: a skeleton, an error with Try Again, or the details.
 */
import { useCallback, useEffect, useRef, useState } from "react"
import { balance, formatMoney, move, OWN_BANK, PROTOTYPE_TRANSFER, type Account } from "@neon/case"
import { Alert } from "@neon/ui/components/alert"
import { Button } from "@neon/ui/components/button"
import { Card, CardContent } from "@neon/ui/components/card"
import { EmptyState } from "@neon/ui/components/empty-state"
import { Skeleton } from "@neon/ui/components/skeleton"
import { Spinner } from "@neon/ui/components/spinner"
import { AccountDetails } from "@/bank/account-details"
import { newPaymentId } from "@/ids"
import { useAutofill, useLoad } from "@/prototype"
import { Screen } from "@/screen"

export function AddMoney({ account, holder, onBack, onAdded, onDone }: {
  account: Account
  /** The client's full name, as another bank asks for it. */
  holder: string
  onBack: () => void
  onAdded: (account: Account) => void
  onDone: () => void
}) {
  const { state, again } = useLoad()
  const [arrived, setArrived] = useState<{ amount: number; balance: number } | null>(null)
  const [id] = useState(newPaymentId)
  const latest = useRef(account)
  useEffect(() => { latest.current = account })

  const arrive = useCallback(() => {
    const result = move(latest.current, { type: "top-up", id, at: new Date().toISOString(), amount: PROTOTYPE_TRANSFER.amount })
    // A refusal here can only be «duplicate»: it already arrived on this visit.
    if (!result.ok) return
    onAdded(result.account)
    setArrived({ amount: PROTOTYPE_TRANSFER.amount, balance: balance(result.account) })
  }, [id, onAdded])
  useEffect(() => {
    if (state !== "ready" || arrived) return
    const t = setTimeout(arrive, PROTOTYPE_TRANSFER.seconds * 1000)
    return () => clearTimeout(t)
  }, [state, arrived, arrive])
  useAutofill(() => { if (state === "ready" && !arrived) arrive() })

  return (
    <Screen
      onBack={onBack}
      title="Add Money"
      lede="Send money from your account at another bank to these details."
      actions={arrived ? <Button block onClick={onDone}>Done</Button> : undefined}
    >
      {state === "loading" && (
        <div aria-busy="true" aria-label="Loading your account details" className="flex flex-col gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-5 w-2/3" />
            </div>
          ))}
        </div>
      )}
      {state === "error" && (
        <EmptyState tone="error" role="alert" title="Your account details did not load" actions={<Button variant="secondary" onClick={again}>Try Again</Button>}>
          Nothing has changed on your account.
        </EmptyState>
      )}
      {state === "ready" && (
        <>
          <Card variant="glass" aria-label="Your account details">
            <CardContent>
              <AccountDetails accountId={account.id} holder={holder} />
            </CardContent>
            {!arrived && (
              // On the card, not on the bare background, whose lines would cross it.
              <CardContent>
                <p role="status" className="flex items-center gap-2 text-sm text-fg-secondary">
                  <Spinner />
                  Waiting for your transfer. It usually arrives in minutes.
                </p>
              </CardContent>
            )}
          </Card>
          {arrived && (
            <Alert tone="success" title={`${formatMoney(arrived.amount)} arrived`}>
              From your account at {OWN_BANK.name}. Your balance is {formatMoney(arrived.balance)}.
            </Alert>
          )}
        </>
      )}
    </Screen>
  )
}
