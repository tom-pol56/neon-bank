/*
 * AmountInput — ours, not a shadcn file: the large amount of the mockups' Send To,
 * 48 px semibold, centred, the dollar sign before it. Lime while typed (the mockups' «$|»), white once left, red
 * with the reason under it when wrong. The phone's own number pad comes from `inputmode="decimal"`;
 * it is not drawn. The field grows with its text: an invisible copy of the value sets its width.
 * The label is for screen readers; the screen's title says what the amount is for.
 */
import { useId, type ReactNode } from "react"
import { cn } from "cn"

function AmountInput({ value, onChange, label, error, hint, autoFocus, disabled, id, onEnter }: {
  value: string
  onChange: (text: string) => void
  label: string
  /** Why the amount cannot go, in a sentence; replaces the hint. */
  error?: string
  hint?: ReactNode
  autoFocus?: boolean
  disabled?: boolean
  id?: string
  onEnter?: () => void
}) {
  const own = useId()
  const inputId = id ?? own
  const below = `${inputId}-below`
  return (
    <div data-slot="amount-input" className="flex flex-col items-center gap-2">
      <label htmlFor={inputId} className="sr-only">{label}</label>
      <div
        className={cn(
          "flex items-baseline justify-center text-4xl font-semibold tabular-nums",
          error ? "text-error-text" : "text-fg-primary focus-within:text-brand-strong",
          disabled && "text-fg-disabled"
        )}
      >
        <span aria-hidden>$</span>
        <span className="grid">
          <span aria-hidden className="invisible col-start-1 row-start-1 pr-1 whitespace-pre">{value || "0"}</span>
          <input
            id={inputId}
            value={value}
            size={1}
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="done"
            autoFocus={autoFocus}
            disabled={disabled}
            placeholder="0"
            aria-invalid={error ? true : undefined}
            aria-describedby={error || hint ? below : undefined}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") onEnter?.() }}
            className="col-start-1 row-start-1 w-full min-w-0 bg-transparent caret-(--nb-field-caret) outline-none placeholder:text-fg-placeholder"
          />
        </span>
      </div>
      {(error || hint) && (
        <p id={below} role={error ? "alert" : undefined} className={cn("text-center text-(length:--nb-hint-text) leading-(--nb-hint-leading) font-(--nb-hint-weight)", error ? "text-error-text" : "text-fg-secondary")}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

export { AmountInput }
