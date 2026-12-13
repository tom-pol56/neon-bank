/*
 * Input — shadcn/ui (Base UI Input) restyled with @neon/tokens.
 * Our changes to the library file:
 *   - a box around the input (data-slot="input") carries the edge, so a leading icon and the clear button sit inside
 *     the field; edge by state (rest → valid → active → error) lives in index.css, where the order of the rules is
 *     the meaning;
 *   - two ways to name a field, as in the mockups: with a leading `icon` the field
 *     shows only its placeholder; without one, `label` floats — it sits where the placeholder would be while the
 *     field is empty and idle, and moves up as a small caption once the field is active or has a value;
 *   - `inRow`: the field stands in one row with a button (search, filters): the button's height, no floating label —
 *     a `label` becomes the placeholder and the accessible name;
 *   - `onClear` shows a clear button while the field is active and has a value;
 *   - a password field shows a show/hide button at the end; `aria-pressed` says its state;
 *   - sizes from the density; fields are taller than buttons in M and L (field-h); 16 px text in the touch density (iOS zooms into smaller inputs);
 *   - `valid`: the value is accepted (lime edge in dark, green in light) — error is `aria-invalid`;
 *   - lime icon and caret, as in the mockups; disabled is one grey (the placeholder too), never opacity;
 *   - icons are the mockups' own set (./icons), 24 px as in the mockups: the leading icon, the eye
 *     (closed while the password is hidden), the clear cross.
 */
import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"
import { CloseIcon, EyeClosedIcon, EyeIcon } from "./icons"

type InputProps = React.ComponentProps<"input"> & {
  /** Leading icon (from ./icons), drawn in the brand accent. A field with an icon names itself by its placeholder. */
  icon?: React.ReactNode
  /** Floating label, for a field without an icon. Replaces the placeholder. */
  label?: string
  /** In one row with a button: the button's height, no floating label. */
  inRow?: boolean
  /** The value is accepted. Ignored while the field shows an error. */
  valid?: boolean
  /** Shows a clear button while the field is active and has a value. */
  onClear?: () => void
}

function Input({ className, type, icon, label, inRow, valid, onClear, placeholder, id, ...props }: InputProps) {
  const generatedId = React.useId()
  const inputId = id ?? generatedId
  const floating = Boolean(label) && !icon && !inRow
  const [shown, setShown] = React.useState(false)
  const password = type === "password"

  return (
    <div
      data-slot="input"
      data-valid={valid || undefined}
      data-float={floating || undefined}
      className={cn(
        "group/input relative flex w-full min-w-0 items-center gap-2 px-(--nb-field-padding-x)",
        "rounded-(--nb-field-radius) border-(length:--nb-field-border-width) bg-(--nb-field-bg) transition-colors has-[input:disabled]:bg-(--nb-button-disabled-bg)",
        inRow ? "h-(--nb-field-row-height)" : "h-(--nb-field-height)",
        className
      )}
    >
      {icon && (
        <span aria-hidden className="flex shrink-0 text-(color:--nb-field-icon) group-has-[input:disabled]/input:text-(color:--nb-button-disabled-fg) [&_svg]:size-6">
          {icon}
        </span>
      )}
      <InputPrimitive
        id={inputId}
        type={password && shown ? "text" : type}
        // A floating field keeps an empty placeholder: `:placeholder-shown` tells CSS the field is empty.
        placeholder={floating ? " " : inRow ? (placeholder ?? label) : placeholder}
        aria-label={inRow ? label : undefined}
        className={cn(
          "h-full w-full min-w-0 bg-transparent outline-none",
          "text-(length:--nb-field-text) text-(color:--nb-field-fg) caret-(--nb-field-caret)",
          "placeholder:text-(color:--nb-field-placeholder)",
          "disabled:cursor-not-allowed disabled:text-(color:--nb-button-disabled-fg) disabled:placeholder:text-(color:--nb-button-disabled-fg)",
          "file:inline-flex file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-fg-primary"
        )}
        {...props}
      />
      {floating && (
        <label data-slot="input-label" htmlFor={inputId}>
          {label}
        </label>
      )}
      {onClear && (
        <button
          type="button"
          data-slot="input-clear"
          aria-label="Clear"
          tabIndex={-1}
          // Keep focus in the field: the button only appears while the field is active.
          onMouseDown={(e) => e.preventDefault()}
          onClick={onClear}
          // No display class here: index.css shows it only while the field is active and has a value
          // (a `flex` utility would win over that rule, utilities come after components).
          className="size-6 shrink-0 items-center justify-center rounded-full text-fg-secondary hover:wash-hover active:wash-pressed [&_svg]:size-6"
        >
          <CloseIcon />
        </button>
      )}
      {password && (
        <button
          type="button"
          data-slot="input-reveal"
          aria-label="Show password"
          aria-pressed={shown}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setShown((s) => !s)}
          className="flex size-6 shrink-0 items-center justify-center rounded-full text-fg-primary outline-none hover:wash-hover active:wash-pressed focus-visible:focus-ring [&_svg]:size-6"
        >
          {shown ? <EyeIcon /> : <EyeClosedIcon />}
        </button>
      )}
    </div>
  )
}

export { Input }
export type { InputProps }
