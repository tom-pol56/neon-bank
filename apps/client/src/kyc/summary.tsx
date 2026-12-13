/*
 * Check Your Details: everything given, in blocks, each with Edit, before sending; «the information I have provided is
 * true» is confirmed here, once, over all of it.
 * In Review: the success screen, with what happens next as three steps.
 * The application's status then stands on Home (bank/home.tsx) until it is verified.
 * Send Again is this same screen with only the asked blocks to redo: each says «Asked again» until it is redone,
 * and the button waits for all of them.
 */
import { useState } from "react"
import { countryName, docTitle, FUNDS, GENDERS, optionLabel, type Block as Part } from "@neon/case"
import { Badge } from "@neon/ui/components/badge"
import { Button } from "@neon/ui/components/button"
import { Card, CardContent, CardTitle } from "@neon/ui/components/card"
import { Checkbox } from "@neon/ui/components/checkbox"
import { DetailList, type Detail } from "@neon/ui/components/detail-list"
import { Field, FieldError, FieldLabel } from "@neon/ui/components/field"
import { StatusMark } from "@neon/ui/components/status-mark"
import type { Kyc } from "@/kyc/state"
import { useAutofill, useSending } from "@/prototype"
import { Screen } from "@/screen"
import { SuccessScreen } from "@/success"

/** What a resend asks of a block: nothing (no button, as sent), to redo, or redone. */
type Ask = "none" | "asked" | "redone"

function Block({ title, rows, onEdit, ask, edits }: { title: string; rows: Detail[]; onEdit: () => void; ask?: Ask; edits?: [label: string, onPress: () => void][] }) {
  const buttons = edits ?? [["Edit", onEdit] as [string, () => void]]
  const resend = ask === "asked" || ask === "redone"
  return (
    <Card as="section" variant="glass" aria-label={title} className="gap-2">
      <CardContent className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-2">
          <CardTitle as="h2">{title}</CardTitle>
          {ask === "asked" && <Badge variant="warning">Asked again</Badge>}
          {ask === "redone" && <Badge variant="success">Updated</Badge>}
        </span>
        {ask === undefined && (
          <span className="flex flex-wrap gap-2">
            {buttons.map(([label, press]) => (
              <Button key={label} variant="action" onClick={press} aria-label={`${label} ${title}`}>{label}</Button>
            ))}
          </span>
        )}
      </CardContent>
      <CardContent>
        <DetailList items={rows} />
      </CardContent>
      {/* What the bank asked to redo is the screen's main task, so it is a button, not a link: primary
          while it waits, secondary once redone (it can still be redone). */}
      {resend && buttons.length > 0 && (
        <CardContent className="flex flex-col gap-2">
          {buttons.map(([label, press]) => (
            <Button key={label} block variant={ask === "redone" ? "secondary" : "primary"} onClick={press} aria-label={`${label} ${title}`}>{label}</Button>
          ))}
        </CardContent>
      )}
    </Card>
  )
}

export function Summary({ kyc, onBack, onEditDocument, onEditFace, onEditPersonal, onEditBackground, onEditAddress, onSubmitted, asked, redone = [] }: {
  kyc: Kyc
  onBack: () => void
  onEditDocument: () => void
  onEditFace?: () => void
  onEditPersonal: () => void
  onEditBackground: () => void
  onEditAddress: () => void
  onSubmitted: (confirmedAt: string) => void
  /** Sending again: the blocks the bank asked for; the rest stays as sent, without Edit. */
  asked?: Part[]
  redone?: Part[]
}) {
  const again = asked !== undefined
  const ask = (...blocks: Part[]): Ask | undefined => {
    if (!asked) return undefined
    const mine = blocks.filter((b) => asked.includes(b))
    if (mine.length === 0) return "none"
    return mine.every((b) => redone.includes(b)) ? "redone" : "asked"
  }
  const allRedone = !asked || asked.every((b) => redone.includes(b))
  const identityEdits: [string, () => void][] | undefined = asked
    ? [...(asked.includes("document") ? [["Rescan", onEditDocument] as [string, () => void]] : []), ...(asked.includes("face") && onEditFace ? [["Redo Face Check", onEditFace] as [string, () => void]] : [])]
    : undefined
  const { sending, error, ask: askBank } = useSending({ error: "We could not send your details. Nothing is lost: try again in a minute." })
  // When it was confirmed; null while it is not.
  const [sure, setSure] = useState<string | null>(null)
  useAutofill(() => setSure(new Date().toISOString()))
  const d = kyc.document!, p = kyc.personal!, b = kyc.background!, a = kyc.address!

  async function submit() {
    if (sure && (await askBank())) onSubmitted(sure)
  }

  return (
    <Screen
      onBack={onBack}
      title={again ? "Send Again" : "Check Your Details"}
      lede={again ? "Redo what is marked «Asked again», then send. The rest stays as you sent it." : "This is what we will check. Edit anything that is not right."}
      actions={
        <>
          {error && <FieldError>{error}</FieldError>}
          <Button block disabled={!sure || !kyc.faceCheckedAt || !allRedone} loading={sending} onClick={submit}>{again ? "Send Again" : "Submit"}</Button>
        </>
      }
    >
      <Block
        title="Identity Document"
        onEdit={onEditDocument}
        ask={ask("document", "face")}
        edits={identityEdits}
        rows={[
          ["Document", `${docTitle(d.type)}, ${countryName(d.country)}`],
          ["Number", d.number],
          ["Face check", "Done"],
        ]}
      />
      <Block
        title="Personal Information"
        onEdit={onEditPersonal}
        ask={ask("personal")}
        rows={[
          ["Name", [p.firstName, p.middleName, p.lastName].filter(Boolean).join(" ")],
          ["Gender", optionLabel(GENDERS, p.gender)],
          ["Date of birth", p.dateOfBirth],
        ]}
      />
      <Block
        title="Background Information"
        onEdit={onEditBackground}
        ask={ask("background")}
        rows={[
          ["Country of residence", countryName(b.residence)],
          ["Citizenship", countryName(b.citizenship)],
          ["Tax residence and Tax ID", `${countryName(b.taxCountry)}, ${b.taxId}`],
          ["Main source of funds", optionLabel(FUNDS, b.funds)],
          ["Politically exposed person", b.pep ? "Yes" : "No"],
        ]}
      />
      <Block
        title="Residence Address"
        onEdit={onEditAddress}
        ask={ask("address")}
        rows={[
          ["Address", [a.line1, a.line2, a.city, a.region, a.postcode, countryName(a.country)].filter(Boolean).join(", ")],
          ["Proof of address", a.proof?.name ?? ""],
        ]}
      />
      <Field orientation="horizontal" className="items-start">
        <Checkbox id="true" className="mt-1" checked={sure !== null} onCheckedChange={(v) => setSure(v ? new Date().toISOString() : null)} />
        <FieldLabel htmlFor="true" className="text-base font-normal">I confirm that the information I have provided is true and complete</FieldLabel>
      </Field>
    </Screen>
  )
}

type Mark = "done" | "failed" | "working" | "pending"
/** Where the application stands, as the client reads it on this screen. The status comes from the store: when the
 *  back-office decides, the steps change while the screen is open. */
export type Verdict = { status: "in-review" | "verified" | "need-info" | "rejected"; asked: Part[] }

function after(v: Verdict): { title: string; message: string; note: string; steps: [string, Mark][] } {
  if (v.status === "verified")
    return {
      title: "You're Verified!",
      message: "Your account is open",
      note: "Add money, get a card, pay.",
      steps: [["Details sent", "done"], ["Documents checked", "done"], ["Your account is verified: add money, get a card, pay", "done"]],
    }
  if (v.status === "need-info")
    return {
      title: "One More Step",
      message: "We need a few things again",
      note: "On the Home screen you will see what to send again.",
      steps: [["Details sent", "done"], [`We need again: ${v.asked.map((b) => ASKED_WORDS[b].toLowerCase()).join(", ") || "a few details"}`, "pending"], ["Your account is verified: add money, get a card, pay", "pending"]],
    }
  if (v.status === "rejected")
    return {
      title: "We Could Not Verify You",
      message: "Your application was not accepted",
      note: "On the Home screen you can read why and ask us to look again.",
      steps: [["Details sent", "done"], ["We could not verify your documents", "failed"], ["Your account is verified: add money, get a card, pay", "pending"]],
    }
  return {
    title: "Nice Job!",
    message: "Your details are sent for review",
    note: "We will let you know as soon as your account is verified.",
    steps: [["Details sent", "done"], ["We check your documents. Usually a few minutes, up to 1 working day", "working"], ["Your account is verified: add money, get a card, pay", "pending"]],
  }
}

export function InReview({ verdict = { status: "in-review", asked: [] }, onHome }: { verdict?: Verdict; onHome: () => void }) {
  const v = after(verdict)
  return (
    <SuccessScreen
      tone={verdict.status === "rejected" ? "failed" : verdict.status === "need-info" ? "attention" : "success"}
      title={v.title}
      message={v.message}
      note={v.note}
      actions={<Button block onClick={onHome}>Go to Home</Button>}
    >
      <ol aria-label="What happens next" data-verdict={verdict.status} className="mt-4 flex flex-col gap-4 self-center">
        {v.steps.map(([text, state]) => (
          <li key={text} className="flex items-start gap-2 text-sm">
            <StatusMark status={state} className="mt-0.5" />
            <span className={state === "pending" ? "text-fg-secondary" : undefined}>{text}</span>
          </li>
        ))}
      </ol>
    </SuccessScreen>
  )
}

/** What the client is asked to send again, in the client's words. */
export const ASKED_WORDS: Record<Part, string> = {
  document: "A clear photo of your identity document",
  face: "The face check",
  personal: "Your personal information",
  background: "Your tax and background answers",
  address: "A proof of address from the last 3 months",
}
