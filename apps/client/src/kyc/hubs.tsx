/*
 * The two overview screens of verification, as in the mockups:
 *   Verify Your Identity — a card for the document and one for the
 *     face check, «Scan» until done, then the card turns lime and offers «Retake»; Continue once both are done;
 *     «Skip» at the top right is «Later»: it says what skipping means, the account stays limited;
 *   Personal Data — personal information and the address, «Add» then «Edit».
 */
import { countryName, docTitle } from "@neon/case"
import { Button } from "@neon/ui/components/button"
import { FaceScanIcon, HomeIcon, IdCardIcon, PersonIcon } from "@neon/ui/components/icons"
import { TaskCard } from "@neon/ui/components/task-card"
import type { Kyc } from "@/kyc/state"
import { Screen } from "@/screen"

function Later({ onLater }: { onLater: () => void }) {
  return <Button variant="ghost" className="-mr-3 h-11 px-3 text-sm font-normal" onClick={onLater}>Later</Button>
}

export function IdentityHub({ kyc, onBack, onLater, onDocument, onFace, onContinue }: {
  kyc: Kyc
  onBack: () => void
  onLater: () => void
  onDocument: () => void
  onFace: () => void
  onContinue: () => void
}) {
  return (
    <Screen
      onBack={onBack}
      aside={<Later onLater={onLater} />}
      title="Verify Your Identity"
      lede="Use your phone's camera to capture the following:"
      actions={<Button block disabled={!kyc.document || !kyc.faceCheckedAt} onClick={onContinue}>Continue</Button>}
    >
      <TaskCard
        icon={<IdCardIcon />}
        title="Identity Document"
        description={kyc.document ? `${docTitle(kyc.document.type)}, ${countryName(kyc.document.country)}` : "Passport, national ID card, driving licence or residence permit"}
        done={Boolean(kyc.document)}
        action={<Button block variant={kyc.document ? "secondary" : "primary"} onClick={onDocument}>{kyc.document ? "Retake" : "Scan"}</Button>}
      />
      <TaskCard
        icon={<FaceScanIcon />}
        title="Face Check"
        description="A few head moves in front of the camera, to show it is really you"
        done={Boolean(kyc.faceCheckedAt)}
        action={<Button block variant={kyc.faceCheckedAt ? "secondary" : "primary"} onClick={onFace}>{kyc.faceCheckedAt ? "Retake" : "Start"}</Button>}
      />
    </Screen>
  )
}

export function PersonalHub({ kyc, onLater, onPersonal, onAddress, onContinue }: {
  kyc: Kyc
  onLater: () => void
  onPersonal: () => void
  onAddress: () => void
  onContinue: () => void
}) {
  const personalDone = Boolean(kyc.personal && kyc.background)
  return (
    <Screen
      aside={<Later onLater={onLater} />}
      title="Personal Data"
      lede="Last step: your details and where you live, to open your account."
      actions={<Button block disabled={!personalDone || !kyc.address} onClick={onContinue}>Continue</Button>}
    >
      <TaskCard
        icon={<PersonIcon />}
        title="Personal Information"
        description="Name, date of birth, tax residence"
        done={personalDone}
        action={<Button block variant={personalDone ? "secondary" : "primary"} onClick={onPersonal}>{personalDone ? "Edit" : "Add Data"}</Button>}
      />
      <TaskCard
        icon={<HomeIcon />}
        title="Residence Address"
        description="Where you live now, with a recent proof"
        done={Boolean(kyc.address)}
        action={<Button block variant={kyc.address ? "secondary" : "primary"} onClick={onAddress}>{kyc.address ? "Edit" : "Add Address"}</Button>}
      />
    </Screen>
  )
}
