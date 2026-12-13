/*
 * Face check:
 *   Before the Face Check — what is taken, why, how long it is kept, and an explicit consent to
 *     processing biometric data; the mockups go straight to the camera;
 *   Face Check — an oval frame over the camera, one instruction at a time («Look straight»,
 *     «Turn your head to the left»…), «Analyzing…»; the frame turns lime when the face is in it; «Face not
 *     recognised» with Try Again when the check fails (server switch: Error), the connection message on No response.
 */
import { useEffect, useRef, useState } from "react"
import { Button } from "@neon/ui/components/button"
import { CameraFrame } from "@neon/ui/components/camera"
import { Checkbox } from "@neon/ui/components/checkbox"
import { Field, FieldLabel } from "@neon/ui/components/field"
import { FaceScanIcon } from "@neon/ui/components/icons"
import { Progress } from "@neon/ui/components/progress"
import { Spinner } from "@neon/ui/components/spinner"
import { CameraScreen } from "@/camera-screen"
import { FaceDrawing } from "@/kyc/illustrations"
import { NO_CONNECTION, useAutofill, useRespond } from "@/prototype"
import { Screen } from "@/screen"

const POINTS: [string, string][] = [
  ["What we take", "A short video of your face while you follow a few moves."],
  ["Why", "To check it is you, live, and matches your document's photo."],
  ["How long we keep it", "As long as the law requires, then it is deleted. Never used for anything else."],
]

export function FaceConsent({ agreed, onBack, onStart }: { agreed: boolean; onBack: () => void; onStart: () => void }) {
  const [ok, setOk] = useState(agreed)
  useAutofill(() => setOk(true))
  return (
    <Screen
      onBack={onBack}
      title="Before the Face Check"
      lede="It takes about 30 seconds. Take off glasses and anything covering your face."
      actions={<Button block disabled={!ok} onClick={onStart}>Start Face Check</Button>}
    >
      <ul className="flex flex-col gap-4">
        {POINTS.map(([title, text]) => (
          <li key={title} className="flex flex-col">
            <span className="text-base font-semibold">{title}</span>
            <span className="text-sm text-fg-secondary">{text}</span>
          </li>
        ))}
      </ul>
      <Field orientation="horizontal" className="items-start">
        <Checkbox id="biometric" className="mt-1" checked={ok} onCheckedChange={(v) => setOk(Boolean(v))} />
        <FieldLabel htmlFor="biometric" className="text-base font-normal">I agree that NEON BANK processes my biometric data to verify my identity</FieldLabel>
      </Field>
    </Screen>
  )
}

const MOVES = ["Look straight at the camera", "Turn your head to the left", "Turn your head to the right", "Smile"]

const MOVE_KEYS = ["straight", "left", "right", "smile"]

export function FaceCheck({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const respond = useRespond()
  const [move, setMove] = useState(0)
  const [state, setState] = useState<"out" | "centring" | "moves" | "analyzing" | "failed" | "offline">("out")
  const done = useRef(onDone)
  useEffect(() => { done.current = onDone }, [onDone])

  // The head comes in: out of the oval for 0.8 s, then 1.6 s into it.
  useEffect(() => {
    if (state !== "out" && state !== "centring") return
    const t = setTimeout(() => setState(state === "out" ? "centring" : "moves"), state === "out" ? 800 : 1600)
    return () => clearTimeout(t)
  }, [state])

  // One instruction after another, then the check.
  useEffect(() => {
    if (state !== "moves") return
    const t = setTimeout(() => (move < MOVES.length - 1 ? setMove(move + 1) : setState("analyzing")), 1100)
    return () => clearTimeout(t)
  }, [move, state])

  useEffect(() => {
    if (state !== "analyzing") return
    let live = true
    respond().then((a) => {
      if (!live) return
      if (a === "success") done.current()
      else setState(a === "error" ? "failed" : "offline")
    })
    return () => { live = false }
  }, [state, respond])

  const retry = () => { setMove(0); setState("out") }
  const text =
    state === "failed" ? "Face not recognised" : state === "offline" ? "No connection" : state === "analyzing" ? "Checking…" : state === "out" || state === "centring" ? "Centre your face" : MOVES[move]

  return (
    <CameraScreen
      align="start"
      title="Face Check"
      onBack={onBack}
      instruction="Place your face inside the frame and follow the instructions below"
      footer={(state === "failed" || state === "offline") && <Button block onClick={retry}><FaceScanIcon aria-hidden className="size-6" />Try Again</Button>}
    >
      {/* The frame takes the free height and stands in its middle; the status sits low, over the footer. */}
      <div className="flex w-full flex-1 flex-col items-center justify-center">
        <CameraFrame shape="face" found={state === "centring" || state === "moves" || state === "analyzing"}>
          <div className="face-seek" data-out={state === "out" || state === "failed" || undefined} data-move={state === "moves" ? MOVE_KEYS[move] : undefined}>
            <FaceDrawing className="h-83 w-64" />
          </div>
        </CameraFrame>
      </div>
      <div className="flex w-full flex-col items-center gap-5">
        {/* One height for every state, so nothing moves when the text changes. */}
        <div role="status" className="flex min-h-16 flex-col items-center gap-2 text-center">
          <p className="text-xl font-semibold">{text}</p>
          {(state === "out" || state === "centring") && <p className="text-sm text-fg-secondary">Hold your phone at eye level, in good light</p>}
          {state === "moves" && <p className="text-sm text-fg-secondary">Step {move + 1} of {MOVES.length}</p>}
          {state === "analyzing" && <Spinner className="size-5" />}
          {state === "failed" && <p className="text-sm text-fg-secondary">Make sure your face is lit evenly and fills the frame, then try again.</p>}
          {state === "offline" && <p className="text-sm text-fg-secondary">{NO_CONNECTION}</p>}
        </div>
        {state !== "failed" && state !== "offline" && <Progress aria-label="Face check progress" className="max-w-56" value={state === "moves" ? (move / MOVES.length) * 100 : state === "analyzing" ? 100 : 0} />}
      </div>
    </CameraScreen>
  )
}
