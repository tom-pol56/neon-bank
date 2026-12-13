/*
 * Verify email: six code cells, where the code went (the masked email), a timer before it can be sent again, and errors
 * that say how many attempts are left.
 */
import { useEffect, useState } from "react"
import { Button } from "@neon/ui/components/button"
import { CodeInput } from "@neon/ui/components/code-input"
import { Field, FieldDescription, FieldError } from "@neon/ui/components/field"
import { TEST_LOGIN } from "@/kyc/fixtures"
import { NO_CONNECTION, useAutofill, useRespond } from "@/prototype"
import { Screen } from "@/screen"

const RESEND_AFTER = 45
const ATTEMPTS = 3

/** «amara.okafor@example.com» → «a•••r@example.com». */
const mask = (email: string) => email.replace(/^(.)(.*)(.)@/, (_, a, mid: string, b) => `${a}${"•".repeat(Math.min(mid.length, 3))}${b}@`)

export function VerifyEmail({ email, onBack, onVerified }: { email: string; onBack: () => void; onVerified: () => void }) {
  const respond = useRespond()
  const [code, setCode] = useState("")
  const [left, setLeft] = useState(RESEND_AFTER)
  const [attempts, setAttempts] = useState(ATTEMPTS)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState("")

  useAutofill(() => {
    if (attempts === 0) return
    setCode(TEST_LOGIN.code)
    setError("")
  })

  useEffect(() => {
    if (left === 0) return
    const t = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(t)
  }, [left])

  async function verify() {
    setChecking(true)
    setError("")
    const answer = await respond()
    setChecking(false)
    if (answer === "success") return onVerified()
    if (answer === "no-response") return setError(NO_CONNECTION)
    const now = attempts - 1
    setAttempts(now)
    setError(now > 0 ? `Incorrect code. ${now} ${now === 1 ? "attempt" : "attempts"} left` : "Too many attempts. Request a new code")
  }

  function resend() {
    setLeft(RESEND_AFTER)
    setAttempts(ATTEMPTS)
    setCode("")
    setError("")
    // The button gives way to the timer: focus goes to the code, not to <body>.
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>('[data-slot="code-cell"]')?.focus())
  }

  const blocked = attempts === 0
  return (
    <Screen
      onBack={onBack}
      title="Verify Your Email"
      lede={<>We sent a 6-digit code to <span className="text-fg-primary">{mask(email)}</span></>}
      actions={
        <>
          {left > 0 ? (
            <p className="text-center text-base font-semibold text-fg-secondary tabular-nums">Resend code in 0:{String(left).padStart(2, "0")}</p>
          ) : (
            <Button variant="action" className="self-center" onClick={resend}>
              Resend Code
            </Button>
          )}
          <Button block disabled={code.length < 6 || blocked} loading={checking} onClick={verify}>Verify</Button>
        </>
      }
    >
      <Field data-invalid={Boolean(error) || undefined}>
        <CodeInput
          aria-label="Verification code"
          value={code}
          invalid={Boolean(error) && error !== NO_CONNECTION}
          disabled={blocked}
          onValueChange={(v) => { setCode(v); if (error !== "" && !blocked) setError("") }}
        />
        {error ? <FieldError>{error}</FieldError> : <FieldDescription>Prototype: any 6 digits work</FieldDescription>}
      </Field>
    </Screen>
  )
}
