/*
 * Current Residence Address.
 * From the mockups: «Please use only Latin characters», address line 1 and 2, town, region, postcode, a «Utility
 * bill» attachment with a plus, «Done».
 * Mine: line 2 and region are optional and say so; the country comes from Background Information and can be
 * changed; the attachment says which documents count, how recent, and which files; errors name the field.
 */
import { useState } from "react"
import { COUNTRY_ITEMS } from "@neon/case"
import { Button } from "@neon/ui/components/button"
import { Field, FieldDescription, FieldError, FieldGroup } from "@neon/ui/components/field"
import { FileInput } from "@neon/ui/components/file-input"
import { Input } from "@neon/ui/components/input"
import { Select } from "@neon/ui/components/select"
import { TEST_ADDRESS } from "@/kyc/fixtures"
import { isLatinText, type AddressInput } from "@/kyc/state"
import { useAutofill } from "@/prototype"
import { Screen } from "@/screen"
import { focusFirstError } from "@/screen-start"

type TextKey = "line1" | "line2" | "city" | "region" | "postcode"
const FIELDS: [TextKey, string, boolean, string][] = [
  ["line1", "Address line 1", true, "address-line1"],
  ["line2", "Address line 2 (optional)", false, "address-line2"],
  ["city", "Town / City", true, "address-level2"],
  ["region", "Region / State (optional)", false, "address-level1"],
  ["postcode", "Postcode / ZIP", true, "postal-code"],
]

export function AddressForm({ initial, onBack, onDone }: { initial: AddressInput; onBack: () => void; onDone: (a: AddressInput) => void }) {
  const [a, setA] = useState(initial)
  const [shown, setShown] = useState<Record<string, boolean>>({})
  const [fileError, setFileError] = useState("")

  useAutofill(() => { setA(TEST_ADDRESS); setShown({}); setFileError("") })

  const error = (k: TextKey, required: boolean) => {
    const v = a[k].trim()
    if (v === "") return required ? "Fill this in" : ""
    return isLatinText(v) ? "" : "Use Latin letters and digits only"
  }
  const errors = Object.fromEntries(FIELDS.map(([k, , req]) => [k, error(k, req)])) as Record<TextKey, string>
  const ok = Object.values(errors).every((e) => !e) && a.country && a.proof
  const all = () => setShown(Object.fromEntries([...FIELDS.map(([k]) => [k, true]), ["country", true], ["proof", true]]))

  return (
    <Screen
      onBack={onBack}
      title="Current Residence Address"
      lede="Please use only Latin characters, as in your bank documents."
      actions={<Button block onClick={() => { if (ok) return onDone(a); all(); focusFirstError() }}>Done</Button>}
    >
      <FieldGroup>
        {FIELDS.map(([k, label, , auto]) => {
          const e = shown[k] ? errors[k] : ""
          return (
            <Field key={k} data-invalid={Boolean(e) || undefined}>
              <Input
                id={k}
                label={label}
                autoComplete={auto}
                value={a[k]}
                valid={a[k].trim() !== "" && !errors[k]}
                aria-invalid={Boolean(e) || undefined}
                onChange={(ev) => setA({ ...a, [k]: ev.target.value })}
                onBlur={() => setShown({ ...shown, [k]: true })}
                onClear={() => setA({ ...a, [k]: "" })}
              />
              {e && <FieldError>{e}</FieldError>}
            </Field>
          )
        })}
        <Field data-invalid={(shown.country && !a.country) || undefined}>
          <Select id="address-country" label="Country" items={COUNTRY_ITEMS} value={a.country} valid={Boolean(a.country)} invalid={shown.country && !a.country} onValueChange={(v) => setA({ ...a, country: v })} />
          {shown.country && !a.country && <FieldError>Choose one</FieldError>}
        </Field>
        <Field data-invalid={Boolean(fileError || (shown.proof && !a.proof)) || undefined}>
          <FileInput
            id="proof"
            label="Proof of address"
            file={a.proof}
            accept=".pdf,.jpg,.jpeg,.png"
            maxMb={10}
            invalid={Boolean(fileError || (shown.proof && !a.proof))}
            aria-describedby="proof-hint"
            onError={setFileError}
            onFileChange={(f) => { setFileError(""); setA({ ...a, proof: f }) }}
          />
          {fileError || (shown.proof && !a.proof) ? (
            <FieldError id="proof-hint">{fileError || "Attach a utility bill or a bank statement"}</FieldError>
          ) : (
            <FieldDescription id="proof-hint">A bill or bank statement under 3 months old, with your name and this address</FieldDescription>
          )}
        </Field>
      </FieldGroup>
    </Screen>
  )
}
