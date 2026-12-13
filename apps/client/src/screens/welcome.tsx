/*
 * Welcome: «Welcome to» 20 semibold, the wordmark (the
 * mockup's own vectors: the glowing ring for the O, the lime N), the tagline 14 semibold, two actions at the bottom.
 * Mine: «Create Account» instead of «Register now» (says what happens), Title Case on the buttons, the tagline fixed
 * («in your hands»).
 */
import { Button } from "@neon/ui/components/button"
import { Screen } from "@/screen"
import { Wordmark } from "@/wordmark"

export function Welcome({ onStart, onLogIn }: { onStart: () => void; onLogIn: () => void }) {
  return (
    <Screen
      actions={
        <>
          <Button block onClick={onStart}>Create Account</Button>
          <Button block variant="secondary" onClick={onLogIn}>Already Have an Account</Button>
        </>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-20 text-center">
        <p className="welcome-fade text-xl font-semibold text-fg-secondary">Welcome to</p>
        <h1 tabIndex={-1} className="outline-none">
          <Wordmark className="h-28 w-61.75" />
        </h1>
        <p data-late className="welcome-fade text-sm font-semibold text-fg-secondary">Secure digital banking in your hands</p>
      </div>
    </Screen>
  )
}
