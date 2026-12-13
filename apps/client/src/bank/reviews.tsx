/*
 * The bank's reviews as the client meets them: never the rule's name, never the operator's note.
 *   - asked: «Action needed», what to tell and why, Answer → Source of Funds;
 *   - answered: «We are checking your answer»;
 *   - restricted: a banner over Home, what still works and what is paused, and Contact Support: the client asks the
 *     bank to look again, in their own words; once per decision, then «We have your request».
 * Source of Funds: where the money came from (the list of the background question), a document, a note; sent
 * through the prototype's server and the model's `review-answer`.
 */
import { useState } from "react"
import { caseAmount, clientReadsReview, COMMENT_MAX, FUNDS, move, waitingAppeal, partyName, type Account, type Funds, type Review } from "@neon/case"
import { Alert } from "@neon/ui/components/alert"
import { Badge } from "@neon/ui/components/badge"
import { Button } from "@neon/ui/components/button"
import { Card, CardContent, CardTitle } from "@neon/ui/components/card"
import { Field, FieldDescription, FieldError } from "@neon/ui/components/field"
import { FileInput } from "@neon/ui/components/file-input"
import { Input } from "@neon/ui/components/input"
import { Select } from "@neon/ui/components/select"
import { useToast } from "@neon/ui/components/toast"
import { useAutofill, useSending } from "@/prototype"
import { Screen } from "@/screen"

/** Over Home: a restriction first, then what the bank asks, then what it is checking. */
export function ReviewNotices({ account, onAnswer, onAppeal }: { account: Account; onAnswer: (r: Review) => void; onAppeal: (r: Review) => void }) {
  const asked = account.reviews.filter((r) => r.status === "asked")
  const answered = account.reviews.filter((r) => r.status === "answered")
  const restricted = account.reviews.find((r) => r.status === "restricted")
  return (
    <>
      {account.restriction && restricted && (
        <Alert
          tone="warning"
          role="status"
          title="Your account is restricted"
          action={waitingAppeal(restricted) ? undefined : <Button variant="secondary" onClick={() => onAppeal(restricted)}>Contact Support</Button>}
        >
          {clientReadsReview(restricted, undefined, "")}
        </Alert>
      )}
      {asked.map((r) => {
        // One case may hold several payments: asked about them all.
        const { t, text } = caseAmount(account, r)
        return (
          <Card key={r.id} as="section" variant="glass" aria-label="Action needed">
            <CardContent className="flex items-center justify-between gap-2">
              <CardTitle as="h2">A question about a payment</CardTitle>
              <Badge variant="warning">Action needed</Badge>
            </CardContent>
            <CardContent className="flex flex-col gap-1 text-sm">
              <p>{clientReadsReview(r, t, text)}</p>
              {t && <p className="text-fg-secondary">{t.kind === "received" ? "From" : "To"} {partyName(t.party)}, {text}</p>}
            </CardContent>
            <CardContent>
              <Button block onClick={() => onAnswer(r)}>Answer</Button>
            </CardContent>
          </Card>
        )
      })}
      {answered.length > 0 && (
        <Alert tone="info" role="status" title="We are checking your answer">
          {clientReadsReview(answered[0]!, undefined, "")}
        </Alert>
      )}
    </>
  )
}

export function SourceOfFunds({ account, review, onAccount, onBack, onDone }: { account: Account; review: Review; onAccount: (a: Account) => void; onBack: () => void; onDone: () => void }) {
  const { sending, error, setError, ask } = useSending({ error: "We could not send your answer. Nothing is lost: try again." })
  const toast = useToast()
  const [source, setSource] = useState<Funds | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState("")
  const [note, setNote] = useState("")
  const [tried, setTried] = useState(false)
  const { t, text } = caseAmount(account, review)
  useAutofill(() => {
    setSource("savings")
    setNote("Sale of my car to a friend; the contract is attached.")
    setFile(new File(["%PDF-1.4 synthetic sale contract\n"], "car-sale-contract.pdf", { type: "application/pdf" }))
  })

  async function send() {
    setTried(true)
    if (!source || !file || !(await ask())) return
    const result = move(account, { type: "review-answer", review: review.id, at: new Date().toISOString(), answer: { source, note, proof: { name: file.name, type: file.type, bytes: file.size } } })
    if (!result.ok) return setError(result.error)
    onAccount(result.account)
    toast.add({ type: "success", title: "Answer sent", description: "We will tell you here as soon as we have checked it." })
    onDone()
  }

  return (
    <Screen
      onBack={onBack}
      title="Where Did the Money Come From?"
      lede={`${t ? `About the ${text} ${t.kind === "received" ? "from" : "to"} ${partyName(t.party)}. ` : ""}Your answer stays with the bank.`}
      actions={<>{error && <FieldError>{error}</FieldError>}<Button block disabled={!source || !file} loading={sending} onClick={send}>Send Answer</Button></>}
    >
      <Select id="source" label="Where it came from" items={FUNDS} value={source} valid={Boolean(source)} invalid={tried && !source} onValueChange={(v) => setSource(v as Funds)} />
      <Field data-invalid={(tried && !file) || fileError ? true : undefined}>
        <FileInput id="source-proof" label="A document that shows it" file={file} accept=".pdf,.jpg,.jpeg,.png" maxMb={10} invalid={Boolean(fileError || (tried && !file))} aria-describedby="source-proof-hint" onError={setFileError} onFileChange={(f) => { setFile(f); setFileError("") }} />
        {fileError ? <FieldError>{fileError}</FieldError> : <FieldDescription id="source-proof-hint">A contract, a payslip, a bank statement: PDF, JPG or PNG, up to 10 MB.</FieldDescription>}
      </Field>
      <Field>
        <Input id="source-note" label="Anything we should know (optional)" value={note} maxLength={140} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </Screen>
  )
}

/** Contact Support on a restriction: why the bank should look again, sent to the review the operator decides. */
export function AskForReview({ account, review, onAccount, onBack, onDone }: { account: Account; review: Review; onAccount: (a: Account) => void; onBack: () => void; onDone: () => void }) {
  return (
    <AskToLookAgain
      lede="Tell us why the restriction should be lifted. A person at the bank reads it and answers here."
      max={COMMENT_MAX}
      onBack={onBack}
      onDone={onDone}
      onSend={(note) => {
        const result = move(account, { type: "review-appeal", review: review.id, at: new Date().toISOString(), note })
        if (!result.ok) return result.error
        onAccount(result.account)
        return null
      }}
    />
  )
}

/**
 * «Ask Us to Look Again»: the client's own words to the bank about a decision, for a restricted account
 * and for a rejected application alike. `onSend` records it and answers an error or null.
 */
export function AskToLookAgain({ lede, max, onSend, onBack, onDone }: { lede: string; max: number; onSend: (note: string) => string | null; onBack: () => void; onDone: () => void }) {
  const { sending, error, setError, ask } = useSending({ error: "We could not send your request. Nothing is lost: try again." })
  const toast = useToast()
  const [note, setNote] = useState("")
  const [tried, setTried] = useState(false)
  useAutofill(() => setNote("The money is from selling my car; I sent the contract."))
  const missing = note.trim() === ""

  async function send() {
    setTried(true)
    if (missing || !(await ask())) return
    const problem = onSend(note)
    if (problem) return setError(problem)
    toast.add({ type: "success", title: "Request sent", description: "We will answer here within a working day." })
    onDone()
  }

  return (
    <Screen
      onBack={onBack}
      title="Ask Us to Look Again"
      lede={lede}
      actions={<>{error && <FieldError>{error}</FieldError>}<Button block loading={sending} onClick={send}>Send Request</Button></>}
    >
      <Field data-invalid={tried && missing ? true : undefined}>
        <Input id="appeal-note" label="Why we should look again" value={note} maxLength={max} aria-invalid={tried && missing ? true : undefined} onChange={(e) => setNote(e.target.value)} />
        {tried && missing ? <FieldError>Tell us why we should look again.</FieldError> : <FieldDescription>Up to {max} characters.</FieldDescription>}
      </Field>
    </Screen>
  )
}
