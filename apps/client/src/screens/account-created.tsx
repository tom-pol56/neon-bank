/*
 * Account created, on the success screen.
 * One success screen instead of three in a row; the note says what identity verification needs and
 * how long it takes, so the next step is not a surprise; the action names it («Verify Identity», not «Awesome!»).
 */
import { Button } from "@neon/ui/components/button"
import { SuccessScreen } from "@/success"

export function AccountCreated({ onContinue }: { onContinue: () => void }) {
  return (
    <SuccessScreen
      title="Congratulations!"
      message="Your account is created"
      note="Next, verify your identity: an ID, a selfie and your address. About 5 minutes."
      actions={<Button block onClick={onContinue}>Verify Identity</Button>}
    />
  )
}
