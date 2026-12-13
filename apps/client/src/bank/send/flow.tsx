/*
 * Send money, or ask for it: the same people and the same steps, other words and another action of the model. Choose
 * the person (`recipient.tsx`), the amount and the confirmation (`amount.tsx`), the result. On the way the phone may be
 * linked (`phone.tsx`).
 */
import { useState } from "react"
import { findPerson, formatMoney, partyName, type Account, type MoneyRequest, type Transaction } from "@neon/case"
import { Avatar } from "@neon/ui/components/avatar"
import { Button } from "@neon/ui/components/button"
import { RequestMoney, SendMoney } from "@/bank/send/amount"
import { CONTACTS, LinkPhone, PhoneCode } from "@/bank/send/phone"
import { ChooseRecipient, type Favourites } from "@/bank/send/recipient"
import { markOf } from "@/bank/words"
import { SuccessScreen } from "@/success"

type Step =
  | { at: "recipient" }
  | { at: "phone" }
  | { at: "code"; phone: string }
  | { at: "linked" }
  | { at: "amount"; to: string }
  | { at: "sent"; transaction: Transaction }
  | { at: "requested"; request: MoneyRequest }

type SendFlowProps = Favourites & {
  mode: "send" | "request"
  /** Start at the amount for this person (Send Money from a transfer's details). */
  to?: string
  account: Account
  onAccount: (account: Account) => void
  onRequested: (account: Account, request: MoneyRequest) => void
  /** The linked phone, kept by the app between visits. */
  phone: string | null
  onPhone: (phone: string) => void
  /** Whether linking it was already offered (once). */
  offered: boolean
  onOffered: () => void
  onExit: () => void
  onReceipt: (t: Transaction) => void
  /** With nothing on the account, Send says so and offers Add Money. */
  onAddMoney: () => void
}

export function SendFlow({ mode, to, account, onAccount, onRequested, phone, onPhone, offered, onOffered, onExit, onReceipt, onAddMoney, favourites, onFavourite }: SendFlowProps) {
  const [step, setStep] = useState<Step>(to ? { at: "amount", to } : { at: "recipient" })
  const stars = { favourites, onFavourite }
  const toRecipient = () => setStep({ at: "recipient" })

  switch (step.at) {
    case "recipient":
      return (
        <ChooseRecipient
          {...stars}
          title={mode === "send" ? "Choose Recipient" : "Request From"}
          verb={mode === "send" ? "Send to" : "Request from"}
          account={account}
          phone={phone}
          offered={offered}
          onOffered={onOffered}
          onBack={onExit}
          onChoose={(p) => setStep({ at: "amount", to: p.id })}
          onLink={() => setStep({ at: "phone" })}
        />
      )
    case "phone":
      return <LinkPhone onBack={toRecipient} onSent={(number) => setStep({ at: "code", phone: number })} />
    case "code":
      return <PhoneCode phone={step.phone} onBack={() => setStep({ at: "phone" })} onVerified={() => { onPhone(step.phone); setStep({ at: "linked" }) }} />
    case "linked":
      return (
        <SuccessScreen
          title="Phone Number Linked"
          message={`${CONTACTS.length} of your contacts use NEON BANK`}
          note="They are in your list now, under Favorites, Recents or Contacts."
          actions={<Button block onClick={toRecipient}>See My Contacts</Button>}
        >
          <div aria-hidden className="mt-6 flex justify-center -space-x-3">
            {CONTACTS.slice(0, 5).map((p) => <Avatar key={p.id} {...markOf(p)} className="ring-2 ring-surface-page" />)}
          </div>
        </SuccessScreen>
      )
    case "amount": {
      const common = { ...stars, account, person: findPerson(step.to)!, onBack: to ? onExit : toRecipient }
      return mode === "send" ? (
        <SendMoney {...common} onAddMoney={onAddMoney} onSent={(next, transaction) => { onAccount(next); setStep({ at: "sent", transaction }) }} />
      ) : (
        <RequestMoney {...common} onRequested={(next, request) => { onRequested(next, request); setStep({ at: "requested", request }) }} />
      )
    }
    case "requested":
      return (
        <SuccessScreen
          title="Request Sent"
          message={`You asked ${partyName(findPerson(step.request.from)!)} for ${formatMoney(step.request.amount)}`}
          note="It waits on Home until they pay. You can cancel it there."
          actions={<Button block onClick={onExit}>Done</Button>}
        />
      )
    case "sent":
      return (
        <SuccessScreen
          title="Transfer Successful"
          message={`You sent ${formatMoney(step.transaction.amount)} to ${partyName(step.transaction.party)}`}
          note="The money is theirs now."
          actions={
            <>
              <Button block onClick={onExit}>Done</Button>
              <Button block variant="secondary" onClick={() => onReceipt(step.transaction)}>View Receipt</Button>
            </>
          }
        />
      )
  }
}
