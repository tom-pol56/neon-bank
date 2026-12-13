/*
 * Identity document, step by step:
 *   Choose Your Document — issuing country, then the document type: a scanner has to know what it is
 *     looking for;
 *   Camera Access — a card with a switch; if access is refused, a dialog says how to allow it;
 *   Scanner — the photo moves into focus, the frame turns lime, «Analyzing…», and
 *     the photo takes itself (kyc/scene.tsx); the shutter stays for doing it by hand; one side at a time;
 *   Check the Photo — the shot with what was checked, Retake or Use Photo; a failed check says
 *     what to fix.
 * The prototype has no camera: the «camera» shows a photo with a specimen card, and the server's answer decides whether
 * the shot passes, fails a check or never uploads.
 */
import { useEffect, useRef, useState } from "react"
import { COUNTRY_ITEMS, docTypesFor, SPECIMEN, type DocType } from "@neon/case"
import { Button } from "@neon/ui/components/button"
import { PhotoPreview, ShutterButton } from "@neon/ui/components/camera"
import { Card, CardContent } from "@neon/ui/components/card"
import { ChoiceCard, ChoiceGroup } from "@neon/ui/components/choice"
import { Dialog } from "@neon/ui/components/dialog"
import { FieldDescription, FieldError } from "@neon/ui/components/field"
import { Select } from "@neon/ui/components/select"
import { StatusMark, type Status } from "@neon/ui/components/status-mark"
import { Switch } from "@neon/ui/components/switch"
import camera from "@/assets/camera.png"
import { CameraScreen } from "@/camera-screen"
import { DocumentShot, preloadScene, SCAN_MS, ScannerScene, type ScanPhase } from "@/kyc/scene"
import { NO_CONNECTION, useAutofill, useRespond } from "@/prototype"
import { Screen } from "@/screen"

export function ChooseDocument({ country, type, onBack, onNext }: {
  country: string | null
  type: DocType | null
  onBack: () => void
  onNext: (country: string, type: DocType) => void
}) {
  const [c, setC] = useState(country)
  const [t, setT] = useState<DocType | null>(type)
  useAutofill(() => { setC(SPECIMEN.document.country); setT(SPECIMEN.document.type) })
  const types = docTypesFor(c)
  const typeOk = t !== null && types.some((d) => d.value === t)

  return (
    <Screen
      onBack={onBack}
      title="Choose Your Document"
      lede="It must be valid and show your photo. We use it to confirm your identity."
      actions={<Button block disabled={!c || !typeOk} onClick={() => c && t && onNext(c, t)}>Continue</Button>}
    >
      <Select id="doc-country" label="Issuing country" items={COUNTRY_ITEMS} value={c} valid={Boolean(c)} onValueChange={(v) => setC(v)} />
      {c && (
        <ChoiceGroup aria-label="Document type" value={typeOk ? t : null} onValueChange={(v) => setT(v as DocType)}>
          {types.map((d) => (
            <ChoiceCard key={d.value} value={d.value} title={d.title} description={d.description} />
          ))}
        </ChoiceGroup>
      )}
    </Screen>
  )
}

export function CameraAccess({ onBack, onGranted }: { onBack: () => void; onGranted: () => void }) {
  const respond = useRespond()
  const [on, setOn] = useState(false)
  const [asking, setAsking] = useState(false)
  const [refused, setRefused] = useState(false)
  const [error, setError] = useState("")

  async function ask(next: boolean) {
    if (!next) return setOn(false)
    setAsking(true)
    setError("")
    const answer = await respond()
    setAsking(false)
    if (answer === "success") setOn(true)
    else if (answer === "error") setRefused(true)
    else setError("The camera did not answer. Close other apps that use it and try again")
  }

  useAutofill(() => {
    if (!on && !asking) void ask(true)
  })
  useEffect(preloadScene, [])

  return (
    <Screen
      onBack={onBack}
      title="Camera Access"
      lede="To scan your document and take a selfie, allow NEON BANK to use the camera."
      actions={<Button block disabled={!on} onClick={onGranted}>Continue</Button>}
    >
      <Card as="section" variant="glass">
        <CardContent className="flex items-center gap-2">
          <img src={camera} alt="" className="size-8 shrink-0" />
          <span className="flex-1 text-base font-semibold" id="camera-label">Camera</span>
          <Switch aria-labelledby="camera-label" aria-describedby="camera-why" checked={on} disabled={asking} onCheckedChange={ask} />
        </CardContent>
        <CardContent>
          <p id="camera-why" className="text-sm">Used only for these two steps. Nothing else is recorded.</p>
        </CardContent>
      </Card>
      {error && <FieldError>{error}</FieldError>}
      <FieldDescription>Prototype: the camera is drawn, nothing is filmed.</FieldDescription>
      <Dialog
        open={refused}
        onOpenChange={setRefused}
        title="How to Allow the Camera"
        description="Camera access is off. Allow it in the settings, then come back."
        actions={
          <>
            <Button variant="secondary" onClick={() => setRefused(false)}>Cancel</Button>
            <Button onClick={() => { setRefused(false); setOn(true) }}>I Allowed It</Button>
          </>
        }
      />
    </Screen>
  )
}

const SCAN_STATUS: Record<ScanPhase, string> = {
  searching: "Looking for the document…",
  focusing: "Focusing…",
  analyzing: "Analyzing…",
  captured: "Photo taken",
}

export function Scanner({ side, sides, type, onBack, onShot }: {
  side: "front" | "back"
  sides: 1 | 2
  type: DocType | null
  onBack: () => void
  onShot: () => void
}) {
  const [phase, setPhase] = useState<ScanPhase>("searching")
  const shot = useRef(onShot)
  useEffect(() => { shot.current = onShot }, [onShot])

  // The prototype's chain; pressing the shutter only skips the rest of it.
  useEffect(() => {
    const next = { searching: "focusing", focusing: "analyzing", analyzing: "captured" } as const
    const t = setTimeout(() => (phase === "captured" ? shot.current() : setPhase(next[phase])), SCAN_MS[phase])
    return () => clearTimeout(t)
  }, [phase])

  const name = sides === 1 ? "Photo Page" : side === "front" ? "Front Side" : "Back Side"
  return (
    <CameraScreen
      title={`Scan ${name}`}
      onBack={onBack}
      instruction={
        phase !== "searching"
          ? "Hold still, the photo takes itself"
          : side === "back"
            ? "Turn the document over and keep it inside the frame"
            : "Place the whole document inside the frame, in good light"
      }
      scene={<ScannerScene phase={phase} side={side} type={type} status={SCAN_STATUS[phase]} />}
      footer={
        <>
          <ShutterButton disabled={phase === "searching"} onClick={() => setPhase("captured")} />
          {sides === 2 && <p className="text-sm text-fg-secondary">Side {side === "front" ? 1 : 2} of 2</p>}
        </>
      }
    />
  )
}

// [passed, failed]
const CHECKS: [string, string][] = [
  ["All four corners are in the photo", "A corner is cut off"],
  ["The text is sharp and readable", "The text is blurry"],
  ["No glare on the photo or the text", "Glare covers part of the document"],
]

export function CheckPhoto({ side, type, onRetake, onUse }: {
  side: "front" | "back"
  type: DocType | null
  onRetake: () => void
  onUse: () => void
}) {
  const respond = useRespond()
  // One check per photo: the switch sets the next answer, it must not change a result already on screen.
  const [check] = useState(() => respond)
  const [state, setState] = useState<"checking" | "ok" | "blurry" | "offline">("checking")

  useEffect(() => {
    let live = true
    check().then((a) => live && setState(a === "success" ? "ok" : a === "error" ? "blurry" : "offline"))
    return () => { live = false }
  }, [check])

  return (
    <Screen
      onBack={onRetake}
      title="Check the Photo"
      lede={state === "blurry" ? "Not sharp enough to read. Retake it: hold still, in good light, no flash." : "Make sure everything on the document can be read."}
      actions={
        <>
          {state === "offline" && <FieldError>{NO_CONNECTION}</FieldError>}
          {state === "ok" && <Button block onClick={onUse}>Use Photo</Button>}
          <Button block variant={state === "ok" ? "secondary" : "primary"} disabled={state === "checking"} onClick={onRetake}>Retake</Button>
        </>
      }
    >
      <PhotoPreview>
        <DocumentShot side={side} type={type} blurred={state === "blurry"} />
      </PhotoPreview>
      <ul aria-label="Photo checks" className="flex flex-col gap-2">
        {CHECKS.map(([passed, failedText], i) => {
          const failed = state === "blurry" && i === 1
          const mark: Status = state === "checking" ? "working" : state === "offline" ? "pending" : failed ? "failed" : "done"
          return (
            <li key={passed} className="flex items-center gap-2 text-base text-fg-secondary">
              <StatusMark status={mark} />
              <span className={failed ? "text-error-text" : undefined}>{failed ? failedText : passed}</span>
              <span className="sr-only">{{ done: "passed", failed: "failed", working: "checking", pending: "not checked" }[mark]}</span>
            </li>
          )
        })}
      </ul>
    </Screen>
  )
}
