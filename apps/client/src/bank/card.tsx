/*
 * The card, a tab: the title in the top bar, the card large with its details on it: the full number with Copy, the
 * expiry, and the CVV, which shows itself on a press and hides again after 30 seconds. Under it Freeze, a switch, and
 * the monthly limit with what is spent, changed in a sheet. The card's payments are in History: nothing in the flow
 * makes one, so a list here would always be empty. Freeze, the limit and the CVV go through the prototype's server;
 * every change through the model.
 */
import { useEffect, useRef, useState } from "react"
import { balance, CARD_LIMIT, cardSpentIn, formatMoney, move, parseAmount, type Account, type MoneyAction } from "@neon/case"
import { Alert } from "@neon/ui/components/alert"
import { AmountInput } from "@neon/ui/components/amount-input"
import { BankCard } from "@neon/ui/components/bank-card"
import { Button } from "@neon/ui/components/button"
import { Card, CardContent, CardTitle } from "@neon/ui/components/card"
import { EmptyState } from "@neon/ui/components/empty-state"
import { Progress } from "@neon/ui/components/progress"
import { Sheet } from "@neon/ui/components/sheet"
import { Switch } from "@neon/ui/components/switch"
import { useToast } from "@neon/ui/components/toast"
import { usePhoneScreen } from "@/phone"
import { NO_CONNECTION, useRespond } from "@/prototype"
import { Screen } from "@/screen"

const HIDE_AFTER = 30

export function CardScreen({ account, hidden, onToggleHidden, onAccount }: { account: Account; hidden: boolean; onToggleHidden: () => void; onAccount: (a: Account) => void }) {
  const respond = useRespond()
  const toast = useToast()
  const container = usePhoneScreen()
  const card = account.card
  const [shown, setShown] = useState(false)
  const [busy, setBusy] = useState<"details" | "freeze" | "limit" | null>(null)
  const [error, setError] = useState("")
  const [limitOpen, setLimitOpen] = useState(false)
  const [typed, setTyped] = useState("")
  const [limitError, setLimitError] = useState("")
  const latest = useRef(account)
  useEffect(() => { latest.current = account })

  // A shown CVV hides itself, as a bank app does when the phone is put down.
  useEffect(() => {
    if (!shown) return
    const t = setTimeout(() => setShown(false), HIDE_AFTER * 1000)
    return () => clearTimeout(t)
  }, [shown])

  if (!card) return <Screen tight lead={<h1 tabIndex={-1} className="text-2xl font-normal outline-none">Card</h1>}><EmptyState title="No card yet">Your card is issued once your identity is verified.</EmptyState></Screen>

  const now = new Date().toISOString()
  const spent = cardSpentIn(account, now)

  async function ask(what: "details" | "freeze" | "limit") {
    setBusy(what)
    setError("")
    const answer = await respond()
    setBusy(null)
    if (answer === "success") return true
    const message = answer === "error" ? "We could not do that now. Nothing has changed: try again." : NO_CONNECTION
    if (what === "limit") setLimitError(message)
    else setError(message)
    return false
  }
  function apply(action: MoneyAction) {
    const result = move(latest.current, action)
    if (!result.ok) return result.error
    onAccount(result.account)
    return ""
  }
  async function toggleCvv() {
    if (shown) return setShown(false)
    if (busy) return
    if (await ask("details")) setShown(true)
  }
  async function toggleFreeze(frozen: boolean) {
    if (busy) return
    if (!(await ask("freeze"))) return
    const problem = apply({ type: frozen ? "freeze" : "unfreeze", at: new Date().toISOString() })
    setError(problem)
    if (!problem) toast.add({ type: "success", title: frozen ? "Card frozen" : "Card unfrozen", description: frozen ? "Card payments are declined until you unfreeze it. Transfers still work." : "Card payments go through again." })
  }
  const parsed = parseAmount(typed)
  const limitTyped = parsed.ok ? parsed.cents : null
  const limitWrong = !parsed.ok
    ? ("empty" in parsed ? "" : parsed.error)
    : limitTyped! % 100 !== 0 || limitTyped! < CARD_LIMIT.min || limitTyped! > CARD_LIMIT.max
      ? `Choose whole dollars from ${formatMoney(CARD_LIMIT.min)} to ${formatMoney(CARD_LIMIT.max)}.`
      : ""
  async function saveLimit() {
    if (limitTyped === null || limitWrong || busy) return
    setLimitError("")
    if (!(await ask("limit"))) return
    const problem = apply({ type: "set-limit", at: new Date().toISOString(), monthlyLimit: limitTyped })
    if (problem) return setLimitError(problem)
    setLimitOpen(false)
    toast.add({ type: "success", title: "Monthly limit changed", description: `The card may spend ${formatMoney(limitTyped)} a month.` })
  }

  return (
    <Screen tight lead={<h1 tabIndex={-1} className="text-2xl font-normal outline-none">Card</h1>}>
      <BankCard number={card.number} details={{ cvv: shown ? card.cvv : null, onToggleCvv: () => void toggleCvv(), cvvLoading: busy === "details" }} balance={formatMoney(balance(account))} expires={card.expires} frozen={card.frozen} balanceHidden={hidden} onToggleBalance={onToggleHidden} />
      {error && <Alert tone="error" role="alert">{error}</Alert>}

      <Card variant="glass" as="section" aria-label="Freeze card">
        <CardContent className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span id="freeze-label" className="text-base font-semibold">Freeze card</span>
            <span className="text-sm text-fg-secondary">
              {card.frozen ? "Frozen: card payments are declined; transfers still work. Unfreeze it any time." : "A frozen card declines card payments until you unfreeze it. Transfers still work."}
            </span>
          </div>
          <Switch aria-labelledby="freeze-label" checked={card.frozen} disabled={busy === "freeze"} onCheckedChange={(v) => void toggleFreeze(v)} />
        </CardContent>
      </Card>

      <Card variant="glass" as="section" aria-labelledby="limit-title">
        <CardContent className="flex items-center justify-between gap-2">
          <CardTitle as="h2" id="limit-title">Monthly limit</CardTitle>
        </CardContent>
        <CardContent className="flex flex-col gap-2">
          <Progress value={Math.min(100, Math.round((spent / card.monthlyLimit) * 100))} aria-label="Spent of the monthly limit" />
          <p className="text-sm text-fg-secondary tabular-nums">{formatMoney(spent)} of {formatMoney(card.monthlyLimit)} spent this month</p>
        </CardContent>
        <CardContent>
          <Button block variant="secondary" onClick={() => { setTyped(String(card.monthlyLimit / 100)); setLimitError(""); setLimitOpen(true) }}>Change Limit</Button>
        </CardContent>
      </Card>

      <Sheet
        open={limitOpen}
        onOpenChange={(open) => { if (!open && !busy) setLimitOpen(false) }}
        container={container}
        title="Monthly Limit"
        description="How much the card may spend in a calendar month."
        actions={
          <>
            <Button block disabled={limitTyped === null || Boolean(limitWrong)} loading={busy === "limit"} onClick={saveLimit}>Save Limit</Button>
            <Button block variant="secondary" disabled={busy === "limit"} onClick={() => setLimitOpen(false)}>Cancel</Button>
          </>
        }
      >
        <AmountInput id="limit" label="Monthly limit, in whole dollars" value={typed} onChange={(t) => { setTyped(t); setLimitError("") }} error={limitWrong} hint={`From ${formatMoney(CARD_LIMIT.min)} to ${formatMoney(CARD_LIMIT.max)}`} onEnter={saveLimit} />
        {limitError && <Alert tone="error" role="alert">{limitError}</Alert>}
      </Sheet>
    </Screen>
  )
}
