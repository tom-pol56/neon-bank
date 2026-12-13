/*
 * Log in: email and password, or Face ID.
 * A wrong pair says so without telling which half was wrong, or it would tell who has an account. Face ID is simulated:
 * a web page has none, a real build would use a passkey. «Forgot Password?» says it is not part of this prototype
 * instead of doing nothing.
 */
import { useState } from "react"
import { Button } from "@neon/ui/components/button"
import { Field, FieldDescription, FieldError, FieldGroup } from "@neon/ui/components/field"
import { Input } from "@neon/ui/components/input"
import { FaceIdIcon, KeyIcon, MailIcon } from "@neon/ui/components/icons"
import { TEST_LOGIN } from "@/kyc/fixtures"
import { NO_CONNECTION, useAutofill, useRespond } from "@/prototype"
import { Screen } from "@/screen"
import { isEmail } from "@/screens/email"

const WRONG_PAIR = "Wrong email or password"

export function LogIn({ onBack, onLoggedIn }: { onBack: () => void; onLoggedIn: (email: string) => void }) {
  const respond = useRespond()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState<"" | "password" | "face">("")
  const [error, setError] = useState("")
  const [forgot, setForgot] = useState(false)

  useAutofill(() => {
    setEmail(TEST_LOGIN.email)
    setPassword(TEST_LOGIN.password)
    setError("")
  })

  // Only a wrong pair makes the fields red: a failed Face ID or no connection says nothing about what was typed.
  const wrongPair = error === WRONG_PAIR

  async function logIn(how: "password" | "face") {
    setBusy(how)
    setError("")
    const answer = await respond()
    setBusy("")
    // Face ID names the account by itself, whatever is typed: in the prototype it is Alex Morgan's.
    if (answer === "success") return onLoggedIn(how === "face" ? TEST_LOGIN.email : email)
    if (answer === "no-response") return setError(NO_CONNECTION)
    setError(how === "face" ? "Face ID did not recognise you. Log in with your password" : WRONG_PAIR)
  }

  return (
    <Screen
      onBack={onBack}
      title="Welcome Back!"
      actions={
        <>
          <Button variant="action" className="self-center" onClick={() => setForgot(true)}>Forgot Password?</Button>
          {forgot && <FieldDescription className="text-center">Password reset is not part of this prototype</FieldDescription>}
          <Button block disabled={!isEmail(email) || password === "" || busy !== ""} loading={busy === "password"} onClick={() => logIn("password")}>
            Log In
          </Button>
          <Button block variant="secondary" disabled={busy !== ""} loading={busy === "face"} onClick={() => logIn("face")}>
            <FaceIdIcon className="size-7" />
            Face ID
          </Button>
        </>
      }
    >
      <FieldGroup>
        <Field data-invalid={wrongPair || undefined}>
          <Input
            id="login-email"
            type="email"
            icon={<MailIcon />}
            placeholder="Enter your email"
            aria-label="Email"
            autoComplete="username"
            value={email}
            aria-invalid={wrongPair || undefined}
            onChange={(e) => { setEmail(e.target.value); setError("") }}
            onClear={() => setEmail("")}
          />
        </Field>
        <Field data-invalid={wrongPair || undefined}>
          <Input
            id="login-password"
            type="password"
            icon={<KeyIcon />}
            placeholder="Enter your password"
            aria-label="Password"
            autoComplete="current-password"
            value={password}
            aria-invalid={wrongPair || undefined}
            onChange={(e) => { setPassword(e.target.value); setError("") }}
          />
          {error && <FieldError>{error}</FieldError>}
        </Field>
      </FieldGroup>
    </Screen>
  )
}
