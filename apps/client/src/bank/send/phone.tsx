/*
 * Linking the phone, so the client sees which of their contacts bank here: the number, a code (any six digits in the
 * prototype), done. Reached from Choose Recipient, or on its own from the profile, where the same screens also change
 * the linked number.
 */
import { useState } from "react"
import { PEOPLE } from "@neon/case"
import { Button } from "@neon/ui/components/button"
import { CodeInput } from "@neon/ui/components/code-input"
import { Field, FieldDescription, FieldError } from "@neon/ui/components/field"
import { Input } from "@neon/ui/components/input"
import { Select } from "@neon/ui/components/select"
import { useAutofill, useSending } from "@/prototype"
import { Screen } from "@/screen"
import { SuccessScreen } from "@/success"

const CODES = [
  { value: "+1", label: "+1 United States" },
  { value: "+44", label: "+44 United Kingdom" },
  { value: "+49", label: "+49 Germany" },
  { value: "+372", label: "+372 Estonia" },
  { value: "+380", label: "+380 Ukraine" },
]
/** What Fill This Screen types: 555-01XX, the range kept for fiction. A change needs another number than the first. */
const TEST_NUMBER = { first: "2025550177", changed: "2025550143" }

/** Everyone named in the phone's contacts who banks here. */
export const CONTACTS = PEOPLE.filter((p) => p.name !== "")

/** The number. `current`: the one linked now, when the client changes it. */
export function LinkPhone({ current, onBack, onSent }: { current?: string; onBack: () => void; onSent: (phone: string) => void }) {
  const { sending, error, ask } = useSending({ error: "We could not send the code. Try again in a minute." })
  const [code, setCode] = useState<string | null>("+1")
  const [number, setNumber] = useState("")
  const [tried, setTried] = useState(false)
  useAutofill(() => {
    setCode("+1")
    setNumber(current ? TEST_NUMBER.changed : TEST_NUMBER.first)
  })
  const digits = number.replace(/\D/g, "")
  const wrong = digits.length > 0 && (digits.length < 7 || digits.length > 12 || /[^\d\s\-()]/.test(number))
  const phone = `${code} ${digits.replace(/^(\d{3})(\d{3})(\d+)$/, "$1 $2 $3")}`
  const problem = wrong ? "Enter 7 to 12 digits, without the country code." : phone === current ? "This is the number linked now." : ""

  async function send() {
    setTried(true)
    if (problem || !digits || !code) return
    if (await ask()) onSent(phone)
  }

  return (
    <Screen
      onBack={onBack}
      title={current ? "Change Your Phone" : "Link Your Phone"}
      lede={current ? `Linked now: ${current}. We'll send a one-time code to the new number.` : "We'll send you a one-time code to verify your number."}
      actions={<>{error && <FieldError>{error}</FieldError>}<Button block disabled={!digits} loading={sending} onClick={send}>Continue</Button></>}
    >
      <div className="flex gap-2">
        <div className="w-32 shrink-0">
          <Select id="phone-code" label="Code" items={CODES} value={code} valid={Boolean(code)} onValueChange={setCode} />
        </div>
        <Field data-invalid={problem && tried ? true : undefined} className="min-w-0 flex-1">
          <Input id="phone" type="tel" inputMode="tel" autoComplete="tel-national" label={current ? "New phone number" : "Phone number"} value={number} valid={digits.length >= 7 && !problem} aria-invalid={problem && tried ? true : undefined} onChange={(e) => setNumber(e.target.value)} />
        </Field>
      </div>
      {problem && tried ? <FieldError>{problem}</FieldError> : <FieldDescription>Prototype: any number works; nothing is sent.</FieldDescription>}
    </Screen>
  )
}

export function PhoneCode({ phone, onBack, onVerified }: { phone: string; onBack: () => void; onVerified: () => void }) {
  const { sending, error, setError, ask } = useSending({ error: "The code did not work. Check it and try again." })
  const [code, setCode] = useState("")
  useAutofill(() => setCode("123456"))

  async function verify() {
    if (code.length === 6 && (await ask())) onVerified()
  }

  return (
    <Screen
      onBack={onBack}
      title="Enter the Code"
      lede={`We've sent a 6-digit code to ${phone}.`}
      actions={<Button block disabled={code.length !== 6} loading={sending} onClick={verify}>Verify</Button>}
    >
      <Field data-invalid={error ? true : undefined}>
        <CodeInput id="phone-code-cells" aria-label="6-digit code" value={code} onValueChange={(v) => { setCode(v); setError("") }} invalid={Boolean(error)} />
        {error ? <FieldError>{error}</FieldError> : <FieldDescription>Prototype: any 6 digits work.</FieldDescription>}
      </Field>
    </Screen>
  )
}

type Step = { at: "phone" } | { at: "code"; phone: string } | { at: "linked"; phone: string }

/** From the profile: it ends where it started, with Done. With `current` the number is changed. */
export function PhoneLinking({ current, onBack, onLinked, onDone }: { current?: string; onBack: () => void; onLinked: (phone: string) => void; onDone: () => void }) {
  // The number linked when the flow began: once the new one is set, `current` is the new one.
  const [was] = useState(current)
  const [step, setStep] = useState<Step>({ at: "phone" })
  if (step.at === "phone") return <LinkPhone current={was} onBack={onBack} onSent={(phone) => setStep({ at: "code", phone })} />
  if (step.at === "code") {
    const { phone } = step
    return <PhoneCode phone={phone} onBack={() => setStep({ at: "phone" })} onVerified={() => { onLinked(phone); setStep({ at: "linked", phone }) }} />
  }
  return (
    <SuccessScreen
      title={was ? "Phone Number Changed" : "Phone Number Linked"}
      message={was ? `Your number is ${step.phone}` : `${CONTACTS.length} of your contacts use NEON BANK`}
      note={was ? "Your contacts on NEON BANK still show when you send or request money." : "They show when you send or request money."}
      actions={<Button block onClick={onDone}>Done</Button>}
    />
  )
}
