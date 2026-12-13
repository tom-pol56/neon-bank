/*
 * Identity verification, step by step:
 *   Verify Your Identity (hub) → document: choose → camera access (once) → scan → check the photo → [back side]
 *                              → face: consent → face check
 *   → Documents Received → Personal Data (hub) → Personal Information → Background Information; Residence Address
 *   → Check Your Details → In Review.
 * Edits from «Check Your Details» come back to it. The steps are a typed state, as in app.tsx.
 * A document being chosen or scanned is a draft: it replaces the scanned one only when its last photo is accepted,
 * so going back never leaves a document in the details that was not scanned.
 * Submit hands what was given to the app, which makes the application of it.
 */
import { useState } from "react"
import { codeFrom, COUNTRIES, scanSpecimen, sideCount, type Block, type DocType, type Side } from "@neon/case"
import { Button } from "@neon/ui/components/button"
import { AddressForm } from "@/kyc/address"
import { CameraAccess, CheckPhoto, ChooseDocument, Scanner } from "@/kyc/document"
import { FaceCheck, FaceConsent } from "@/kyc/face"
import { IdentityHub, PersonalHub } from "@/kyc/hubs"
import { BackgroundInfo, PersonalInfo } from "@/kyc/personal"
import { EMPTY_KYC, personalInput, type Kyc } from "@/kyc/state"
import { InReview, Summary, type Verdict } from "@/kyc/summary"
import { SuccessScreen } from "@/success"

type Step =
  | { at: "hub" }
  | { at: "choose" }
  | { at: "camera"; then: "document" | "face" }
  | { at: "scan"; side: Side }
  | { at: "check"; side: Side }
  | { at: "face-consent" }
  | { at: "face" }
  | { at: "received" }
  | { at: "personal-hub" }
  | { at: "personal" }
  | { at: "background" }
  | { at: "address" }
  | { at: "summary" }
  | { at: "in-review" }

export type KycStart = "hub" | "personal-hub" | "summary"

export function KycFlow({ initial, start, asked, verdict, onExit, onLater, onSubmit, onHome }: {
  /** The sent application's status, live from the store, for the screen after sending. */
  verdict?: Verdict
  /** Sending again: the blocks the bank asked for. The flow opens at «Send Again» with only those to redo. */
  asked?: Block[]
  /** Where to open (the prototype's «Jump to»); by default where the client left off. */
  start?: KycStart
  /** What was given before «Later», to carry on from. */
  initial: Kyc | null
  /** Back from the first screen: what was given is kept. */
  onExit: (kyc: Kyc) => void
  /** «Later»: the account stays limited. */
  onLater: (kyc: Kyc) => void
  /** The details were sent: at that moment, once, before «Nice Job!». */
  onSubmit: (kyc: Kyc, confirmedAt: string) => void
  /** After sending, to the home screen. */
  onHome: (kyc: Kyc) => void
}) {
  const [kyc, setKyc] = useState<Kyc>(initial ?? EMPTY_KYC)
  const [step, setStep] = useState<Step>({ at: asked ? "summary" : start ?? (initial?.document && initial.faceCheckedAt ? "personal-hub" : "hub") })
  // Which asked blocks were redone; Send Again waits for all of them.
  const [redone, setRedone] = useState<Block[]>([])
  const did = (block: Block) => setRedone((all) => (all.includes(block) ? all : [...all, block]))
  // Consent is asked after camera access, so either of these means access was given.
  const [camera, setCamera] = useState(Boolean(initial?.document || initial?.faceConsentAt))
  const [draft, setDraft] = useState<{ country: string; type: DocType } | null>(null)
  const doc = draft ?? kyc.document
  const [fromSummary, setFromSummary] = useState(start === "summary" || asked !== undefined)
  const update = (patch: Partial<Kyc>) => setKyc((k) => ({ ...k, ...patch }))
  const go = (s: Step) => setStep(s)
  const docType = doc?.type ?? null
  const sides = sideCount(docType)
  const afterEdit = (s: Step) => go(fromSummary ? { at: "summary" } : s)

  switch (step.at) {
    case "hub":
      return (
        <IdentityHub
          kyc={kyc}
          onBack={() => onExit(kyc)}
          onLater={() => onLater(kyc)}
          onDocument={() => go({ at: "choose" })}
          onFace={() => go(camera ? { at: "face-consent" } : { at: "camera", then: "face" })}
          onContinue={() => go({ at: "received" })}
        />
      )
    case "choose":
      return (
        <ChooseDocument
          country={doc?.country ?? null}
          type={docType}
          onBack={() => { setDraft(null); go(fromSummary ? { at: "summary" } : { at: "hub" }) }}
          onNext={(country, type) => {
            setDraft({ country, type })
            go(camera ? { at: "scan", side: "front" } : { at: "camera", then: "document" })
          }}
        />
      )
    case "camera":
      return (
        <CameraAccess
          onBack={() => go(step.then === "document" ? { at: "choose" } : { at: "hub" })}
          onGranted={() => { setCamera(true); go(step.then === "document" ? { at: "scan", side: "front" } : { at: "face-consent" }) }}
        />
      )
    case "scan":
      return (
        <Scanner
          key={step.side}
          side={step.side}
          sides={sides}
          type={docType}
          onBack={() => go(step.side === "back" ? { at: "check", side: "front" } : { at: "choose" })}
          onShot={() => go({ at: "check", side: step.side })}
        />
      )
    case "check":
      return (
        <CheckPhoto
          key={step.side}
          side={step.side}
          type={docType}
          onRetake={() => go({ at: "scan", side: step.side })}
          onUse={() => {
            if (step.side === "front" && sides === 2) return go({ at: "scan", side: "back" })
            const chosen = draft! // «Choose Your Document» comes before every scan
            update({ document: scanSpecimen(codeFrom(COUNTRIES, chosen.country), chosen.type) })
            did("document")
            setDraft(null)
            afterEdit({ at: "hub" })
          }}
        />
      )
    case "face-consent":
      return (
        <FaceConsent
          agreed={Boolean(kyc.faceConsentAt)}
          onBack={() => go(fromSummary ? { at: "summary" } : { at: "hub" })}
          // The first consent's time stays: a retake cancelled half-way must not date the consent after the check.
          onStart={() => { update({ faceConsentAt: kyc.faceConsentAt ?? new Date().toISOString() }); go({ at: "face" }) }}
        />
      )
    case "face":
      return <FaceCheck onBack={() => go({ at: "face-consent" })} onDone={() => { update({ faceCheckedAt: new Date().toISOString() }); did("face"); afterEdit({ at: "hub" }) }} />
    case "received":
      return (
        <SuccessScreen
          title="Congratulations!"
          message="Your document and face check are received"
          note="Very little is left: your personal details and address."
          actions={<Button block onClick={() => go({ at: "personal-hub" })}>Continue</Button>}
        />
      )
    case "personal-hub":
      return (
        <PersonalHub
          kyc={kyc}
          onLater={() => onLater(kyc)}
          onPersonal={() => go({ at: "personal" })}
          onAddress={() => go({ at: "address" })}
          onContinue={() => { setFromSummary(true); go({ at: "summary" }) }}
        />
      )
    case "personal":
      return (
        <PersonalInfo
          initial={kyc.personal ?? personalInput(kyc.document!.read)}
          fromDocument={!kyc.personal}
          onBack={() => go(fromSummary ? { at: "summary" } : { at: "personal-hub" })}
          onNext={(personal) => { update({ personal }); did("personal"); afterEdit({ at: "background" }) }}
        />
      )
    case "background": {
      const fromPassport = kyc.document?.type === "passport" || kyc.document?.type === "id-card"
      return (
        <BackgroundInfo
          initial={kyc.background ?? { residence: null, citizenship: fromPassport ? kyc.document!.country : null, taxCountry: null, taxId: "", funds: null, pep: false }}
          onBack={() => go(fromSummary ? { at: "summary" } : { at: "personal" })}
          onDone={(background) => { update({ background }); did("background"); afterEdit({ at: "personal-hub" }) }}
        />
      )
    }
    case "address":
      return (
        <AddressForm
          initial={kyc.address ?? { line1: "", line2: "", city: "", region: "", postcode: "", country: kyc.background?.residence ?? null, proof: null }}
          onBack={() => go(fromSummary ? { at: "summary" } : { at: "personal-hub" })}
          onDone={(address) => { update({ address }); did("address"); afterEdit({ at: "personal-hub" }) }}
        />
      )
    case "summary":
      return (
        <Summary
          kyc={kyc}
          asked={asked}
          redone={redone}
          // Sending again has nothing before it but Home.
          onBack={() => (asked ? onHome(kyc) : (setFromSummary(false), go({ at: "personal-hub" })))}
          onEditDocument={() => go({ at: "choose" })}
          onEditFace={() => go({ at: "face-consent" })}
          onEditPersonal={() => go({ at: "personal" })}
          onEditBackground={() => go({ at: "background" })}
          onEditAddress={() => go({ at: "address" })}
          onSubmitted={(confirmedAt) => { onSubmit(kyc, confirmedAt); go({ at: "in-review" }) }}
        />
      )
    case "in-review":
      return <InReview verdict={verdict} onHome={() => onHome(kyc)} />
  }
}
