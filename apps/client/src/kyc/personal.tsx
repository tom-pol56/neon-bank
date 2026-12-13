/*
 * Personal Information comes filled in from the document, to check rather than type; the date of birth is typed
 * (DD/MM/YYYY) and must make you 18 or older. Background Information asks what a bank must know by law: where one lives
 * and pays tax, where the money comes from, and whether one is politically exposed, with what that means.
 * «The information is true» is confirmed once, in the summary.
 */
import { useState } from "react"
import { COUNTRY_ITEMS, FUNDS, GENDERS } from "@neon/case"
import { Button } from "@neon/ui/components/button"
import { Checkbox } from "@neon/ui/components/checkbox"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@neon/ui/components/field"
import { Input } from "@neon/ui/components/input"
import { Select, type SelectItem } from "@neon/ui/components/select"
import { TEST_BACKGROUND, TEST_PERSONAL } from "@/kyc/fixtures"
import { ageOn, formatDateTyping, isLatinName, parseDate, type BackgroundInput, type PersonalInput } from "@/kyc/state"
import { useAutofill } from "@/prototype"
import { Screen } from "@/screen"
import { focusFirstError } from "@/screen-start"

function nameError(v: string, required: boolean) {
  if (v.trim() === "") return required ? "Enter it as on your document" : ""
  return isLatinName(v) ? "" : "Use Latin letters, as on your document"
}

function dateError(v: string) {
  if (v === "") return "Enter your date of birth"
  const d = parseDate(v)
  if (!d) return "Enter a date like 14/03/1994"
  if (d > new Date()) return "This date is in the future"
  if (ageOn(d) > 120) return "Check the year of birth"
  if (ageOn(d) < 18) return "You must be 18 or older to open an account"
  return ""
}

export function PersonalInfo({ initial, fromDocument, onBack, onNext }: {
  initial: PersonalInput
  fromDocument: boolean
  onBack: () => void
  onNext: (p: PersonalInput) => void
}) {
  const [p, setP] = useState(initial)
  const [shown, setShown] = useState<Record<string, boolean>>({})
  useAutofill(() => { setP(TEST_PERSONAL); setShown({}) })
  const set = (k: keyof PersonalInput, v: string) => setP({ ...p, [k]: v })
  const show = (k: string) => setShown({ ...shown, [k]: true })

  const errors = {
    firstName: nameError(p.firstName, true),
    middleName: nameError(p.middleName, false),
    lastName: nameError(p.lastName, true),
    gender: p.gender ? "" : "Choose one",
    dateOfBirth: dateError(p.dateOfBirth),
  }
  const ok = Object.values(errors).every((e) => e === "")
  const err = (k: keyof typeof errors) => (shown[k] ? errors[k] : "")

  const name = (k: "firstName" | "middleName" | "lastName", label: string, hint?: string) => (
    <Field data-invalid={Boolean(err(k)) || undefined}>
      <Input
        id={k}
        label={label}
        autoComplete={k === "firstName" ? "given-name" : k === "lastName" ? "family-name" : "additional-name"}
        value={p[k]}
        valid={p[k] !== "" && !errors[k]}
        aria-invalid={Boolean(err(k)) || undefined}
        aria-describedby={`${k}-hint`}
        onChange={(e) => set(k, e.target.value)}
        onBlur={() => show(k)}
        onClear={() => set(k, "")}
      />
      {err(k) ? <FieldError id={`${k}-hint`}>{err(k)}</FieldError> : hint && <FieldDescription id={`${k}-hint`}>{hint}</FieldDescription>}
    </Field>
  )

  return (
    <Screen
      onBack={onBack}
      title="Personal Information"
      lede={fromDocument ? "Filled in from your document. Correct anything that is wrong." : "Enter your details as on your document."}
      actions={<Button block onClick={() => { if (ok) return onNext(p); setShown({ firstName: true, middleName: true, lastName: true, gender: true, dateOfBirth: true }); focusFirstError() }}>Next</Button>}
    >
      <FieldGroup>
        {name("firstName", "First name")}
        {name("middleName", "Middle name", "Only if it is on your document")}
        {name("lastName", "Last name")}
        <Field data-invalid={Boolean(err("gender")) || undefined}>
          <Select id="gender" label="Gender" items={GENDERS} value={p.gender} valid={Boolean(p.gender)} invalid={Boolean(err("gender"))} onValueChange={(v) => setP({ ...p, gender: v })} />
          {err("gender") && <FieldError>{err("gender")}</FieldError>}
        </Field>
        <Field data-invalid={Boolean(err("dateOfBirth")) || undefined}>
          <Input
            id="dateOfBirth"
            label="Date of birth (DD/MM/YYYY)"
            inputMode="numeric"
            // Not "bday": browsers fill it as 1994-03-14, which this DD/MM/YYYY mask would turn into 19/94/0314.
            autoComplete="off"
            value={p.dateOfBirth}
            valid={p.dateOfBirth !== "" && !errors.dateOfBirth}
            aria-invalid={Boolean(err("dateOfBirth")) || undefined}
            onChange={(e) => set("dateOfBirth", formatDateTyping(e.target.value))}
            onBlur={() => show("dateOfBirth")}
            onClear={() => set("dateOfBirth", "")}
          />
          {err("dateOfBirth") && <FieldError>{err("dateOfBirth")}</FieldError>}
        </Field>
      </FieldGroup>
    </Screen>
  )
}

export function BackgroundInfo({ initial, onBack, onDone }: { initial: BackgroundInput; onBack: () => void; onDone: (b: BackgroundInput) => void }) {
  const [b, setB] = useState(initial)
  const [tried, setTried] = useState(false)
  useAutofill(() => { setB(TEST_BACKGROUND); setTried(false) })
  const taxIdOk = /^[A-Za-z0-9 -]{4,20}$/.test(b.taxId.trim())
  const missing = {
    residence: !b.residence,
    citizenship: !b.citizenship,
    taxCountry: !b.taxCountry,
    taxId: !taxIdOk,
    funds: !b.funds,
  }
  const ok = !Object.values(missing).some(Boolean)
  const bad = (k: keyof typeof missing) => tried && missing[k]

  const select = (k: "residence" | "citizenship" | "taxCountry" | "funds", label: string, items: SelectItem[] = COUNTRY_ITEMS, hint?: string) => (
    <Field data-invalid={bad(k) || undefined}>
      <Select
        id={k}
        label={label}
        items={items}
        value={b[k]}
        valid={Boolean(b[k])}
        invalid={bad(k)}
        aria-describedby={hint ? `${k}-hint` : undefined}
        onValueChange={(v) => setB({ ...b, [k]: v, ...(k === "residence" && !b.taxCountry ? { taxCountry: v } : {}) })}
      />
      {bad(k) ? <FieldError>Choose one</FieldError> : hint && <FieldDescription id={`${k}-hint`}>{hint}</FieldDescription>}
    </Field>
  )

  return (
    <Screen
      onBack={onBack}
      title="Background Information"
      lede="By law, a bank must know where you live, pay tax and get your money."
      actions={<Button block onClick={() => { if (ok) return onDone(b); setTried(true); focusFirstError() }}>Done</Button>}
    >
      <FieldGroup>
        {select("residence", "Country of residence")}
        {select("citizenship", "Citizenship")}
        {select("taxCountry", "Country of tax residence")}
        <Field data-invalid={bad("taxId") || undefined}>
          <Input
            id="taxId"
            label="Tax ID (TIN)"
            value={b.taxId}
            valid={taxIdOk}
            aria-invalid={bad("taxId") || undefined}
            aria-describedby="taxId-hint"
            onChange={(e) => setB({ ...b, taxId: e.target.value })}
            onClear={() => setB({ ...b, taxId: "" })}
          />
          {bad("taxId") ? (
            <FieldError id="taxId-hint">Enter your tax number: 4 to 20 letters and digits</FieldError>
          ) : (
            <FieldDescription id="taxId-hint">Your taxpayer number in that country</FieldDescription>
          )}
        </Field>
        {select("funds", "Main source of funds", FUNDS)}
        <Field orientation="horizontal" className="items-start">
          <Checkbox id="pep" className="mt-1" checked={b.pep} onCheckedChange={(v) => setB({ ...b, pep: Boolean(v) })} />
          <div className="flex flex-col gap-1">
            <FieldLabel htmlFor="pep" className="text-base font-normal">I am a politically exposed person</FieldLabel>
            <FieldDescription>A senior public official, or their family member or close associate</FieldDescription>
          </div>
        </Field>
      </FieldGroup>
    </Screen>
  )
}
