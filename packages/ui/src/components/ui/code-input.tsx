/*
 * CodeInput — a one-time code in separate cells, on Base UI OTP Field.
 * Ours, composed from the library part (shadcn/ui has no Base UI version of it):
 *   - cells are fields: the field's fill, radius, height (field-h) and edges by state, in the same order
 *     as a field (index.css): rest → filled (lime in dark, as in the mockups) → active → error;
 *   - digits only, one-time-code autocomplete, so a phone offers the code from the message;
 *   - `invalid` paints every cell red; the error text is the screen's (FieldError under the cells).
 */
import { OTPField } from "@base-ui/react/otp-field"
import { cn } from "cn"

type CodeInputProps = {
  id?: string
  length?: number
  value: string
  onValueChange: (value: string) => void
  onComplete?: (value: string) => void
  invalid?: boolean
  disabled?: boolean
  /** Accessible name for the whole code, e.g. «Verification code». */
  "aria-label"?: string
  className?: string
}

function CodeInput({ id, length = 6, value, onValueChange, onComplete, invalid, disabled, className, ...aria }: CodeInputProps) {
  return (
    <OTPField.Root
      id={id}
      length={length}
      value={value}
      onValueChange={(v) => onValueChange(v)}
      onValueComplete={(v) => onComplete?.(v)}
      disabled={disabled}
      // The group carries the name; each cell says its place (the library drops a label set on the first cell).
      aria-label={aria["aria-label"]}
      data-slot="code-input"
      className={cn("flex w-full gap-2", className)}
    >
      {Array.from({ length }, (_, i) => (
        <OTPField.Input
          key={i}
          data-slot="code-cell"
          data-filled={value[i] ? "" : undefined}
          aria-invalid={invalid || undefined}
          aria-label={i === 0 ? undefined : `Digit ${i + 1} of ${length}`}
          className={cn(
            "h-(--nb-field-height) w-full min-w-0 flex-1 rounded-(--nb-field-radius) border-(length:--nb-field-border-width)",
            "bg-(--nb-field-bg) text-center text-xl font-semibold tabular-nums text-(color:--nb-field-fg) caret-(--nb-field-caret) transition-colors",
            "disabled:cursor-not-allowed disabled:bg-(--nb-button-disabled-bg) disabled:text-(color:--nb-button-disabled-fg)"
          )}
        />
      ))}
    </OTPField.Root>
  )
}

export { CodeInput }
export type { CodeInputProps }
