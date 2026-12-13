/*
 * Select — Base UI Select, drawn as a NEON BANK field (the mockups' `txt_input` dropdown).
 * Ours, not a shadcn file:
 *   - the trigger is a field: same height, fill, radius and edges by state as Input (rest → valid → open → error, in
 *     index.css); a chevron at the end turns over while the list is open;
 *   - named by a floating label, as a field without an icon: on the value's place while empty, a 12/16 caption over
 *     the value once chosen;
 *   - `inRow`: in one row with a button it has the button's height and shows the value alone;
 *   - the list is a popover under the field, rows as tall as a button (48 in L), the chosen row marked with a lime
 *     check; it never covers the field (`alignItemWithTrigger={false}`) and keeps the theme and density of the
 *     block it was opened from;
 *   - items with a `group` are listed under its name, e.g. reasons to send again and reasons that close a case;
 *     what follows them without a group («Other») is set apart by a line;
 *   - `multiple`: several values, each row with a box like Checkbox's at its start; the list stays open while rows
 *     are ticked; the field shows the first value and «+N», so it keeps its height.
 */
import { Fragment, useRef, useState } from "react"
import { Select as SelectPrimitive } from "@base-ui/react/select"
import { cn } from "cn"
import { surroundingsOf, type Surroundings } from "../../lib/surroundings"
import { CheckIcon, ChevronDownIcon } from "./icons"

type SelectItem = { value: string; label: string; group?: string }

type SelectProps = {
  id?: string
  /** Floating label; also the accessible name. */
  label: string
  items: SelectItem[]
  /** In one row with a button: the button's height, the value without a caption. */
  inRow?: boolean
  /** The value is accepted (lime edge). */
  valid?: boolean
  invalid?: boolean
  disabled?: boolean
  className?: string
  "aria-describedby"?: string
} & (
  | { multiple?: false; value: string | null; onValueChange: (value: string) => void }
  | { multiple: true; value: string[]; onValueChange: (value: string[]) => void }
)

/** Neighbours with the same group together; without groups, one run of rows. */
function inGroups(items: SelectItem[]) {
  const runs: { group?: string; rows: SelectItem[] }[] = []
  for (const item of items) {
    const last = runs.at(-1)
    if (last && last.group === item.group) last.rows.push(item)
    else runs.push({ group: item.group, rows: [item] })
  }
  return runs
}

/** What a closed field of several values says: the first in the list's order, and how many more. */
function manyText(items: SelectItem[], values: string[]) {
  const first = items.find((item) => values.includes(item.value))
  return first ? (values.length > 1 ? `${first.label} +${values.length - 1}` : first.label) : ""
}

function Select(props: SelectProps) {
  const { id, label, items, inRow, valid, invalid, disabled, className, ...rest } = props
  const trigger = useRef<HTMLButtonElement>(null)
  const [around, setAround] = useState<Surroundings>({})
  const chosen = props.multiple ? props.value.length > 0 : props.value !== null && props.value !== ""
  const valueClass = "truncate text-(length:--nb-field-text) leading-(--nb-field-float-value) text-(color:--nb-field-fg) group-data-disabled/select:text-(color:--nb-button-disabled-fg)"
  return (
    <SelectPrimitive.Root<string, boolean>
      items={items}
      multiple={props.multiple ?? false}
      value={props.value}
      onValueChange={(v) => {
        if (props.multiple) props.onValueChange(Array.isArray(v) ? (v as string[]) : [])
        else if (typeof v === "string") props.onValueChange(v)
      }}
      disabled={disabled}
      onOpenChange={(open) => open && setAround(surroundingsOf(trigger.current))}
    >
      <SelectPrimitive.Trigger
        ref={trigger}
        id={id}
        data-slot="select-trigger"
        data-valid={(valid && !invalid) || undefined}
        aria-invalid={invalid || undefined}
        aria-label={label}
        aria-describedby={rest["aria-describedby"]}
        className={cn(
          "group/select flex w-full min-w-0 items-center gap-2 px-(--nb-field-padding-x) text-left",
          "rounded-(--nb-field-radius) border-(length:--nb-field-border-width) bg-(--nb-field-bg) transition-colors",
          "data-disabled:cursor-not-allowed data-disabled:bg-(--nb-button-disabled-bg)",
          inRow ? "h-(--nb-field-row-height)" : "h-(--nb-field-height)",
          className
        )}
      >
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-(--nb-field-float-gap)">
          {!(inRow && chosen) && (<span
            data-slot="select-label"
            data-chosen={chosen || undefined}
            className={cn(
              "truncate group-data-disabled/select:text-(color:--nb-button-disabled-fg)",
              chosen
                ? "text-xs leading-(--nb-field-float-label) text-fg-secondary"
                : "text-(length:--nb-field-text) text-(color:--nb-field-placeholder)"
            )}
          >
            {label}
          </span>)}
          {chosen && (props.multiple ? <span data-slot="select-value" className={valueClass}>{manyText(items, props.value)}</span> : <SelectPrimitive.Value className={valueClass} />)}
        </span>
        <SelectPrimitive.Icon className="flex shrink-0 text-fg-primary group-data-disabled/select:text-(color:--nb-button-disabled-fg) transition-transform data-popup-open:rotate-180">
          <ChevronDownIcon className="size-6" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner {...around} sideOffset={4} alignItemWithTrigger={false} className="z-50 outline-none">
          <SelectPrimitive.Popup
            data-slot="select-popup"
            className={cn(
              "max-h-[min(var(--available-height),22rem)] min-w-(--anchor-width) overflow-y-auto py-1 outline-none",
              "rounded-(--nb-field-radius) bg-(--nb-popover-bg) text-fg-primary shadow-popover",
              "origin-(--transform-origin) transition-[opacity,scale] duration-100 data-ending-style:scale-98 data-ending-style:opacity-0 data-starting-style:scale-98 data-starting-style:opacity-0"
            )}
          >
            <SelectPrimitive.List>
              {inGroups(items).map(({ group, rows }, run) => {
                const list = rows.map((item) => (
                <SelectPrimitive.Item
                  key={item.value}
                  value={item.value}
                  className={cn(
                    "group/item flex h-(--nb-control-h) cursor-default items-center gap-2 px-(--nb-field-padding-x) text-(length:--nb-field-text) outline-none select-none data-highlighted:wash-hover active:wash-pressed",
                    props.multiple ? "justify-start" : "justify-between"
                  )}
                >
                  {props.multiple && (
                    // Checkbox's box, drawn: the row is the control, so the box is a picture of its state.
                    <span
                      aria-hidden
                      data-slot="select-box"
                      className="flex size-4 shrink-0 items-center justify-center rounded-sm border-(length:--nb-field-border-width) border-(color:--nb-checkbox-border) bg-(--nb-checkbox-bg) text-transparent group-data-[selected]/item:border-(color:--nb-checkbox-checked) group-data-[selected]/item:bg-(--nb-checkbox-checked) group-data-[selected]/item:text-(color:--nb-checkbox-mark)"
                    >
                      <CheckIcon className="size-4" />
                    </span>
                  )}
                  <SelectPrimitive.ItemText>{item.label}</SelectPrimitive.ItemText>
                  {!props.multiple && (
                    <SelectPrimitive.ItemIndicator className="flex text-brand-strong">
                      <CheckIcon className="size-6" />
                    </SelectPrimitive.ItemIndicator>
                  )}
                </SelectPrimitive.Item>
                ))
                return group ? (
                  <SelectPrimitive.Group key={group} className="border-line-subtle not-first:border-t">
                    <SelectPrimitive.GroupLabel className="px-(--nb-field-padding-x) pt-2 pb-1 text-xs font-semibold text-fg-secondary">
                      {group}
                    </SelectPrimitive.GroupLabel>
                    {list}
                  </SelectPrimitive.Group>
                ) : run > 0 ? (
                  <SelectPrimitive.Group key={rows[0]?.value} className="border-t border-line-subtle">
                    {list}
                  </SelectPrimitive.Group>
                ) : (
                  <Fragment key={rows[0]?.value}>{list}</Fragment>
                )
              })}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}

export { Select }
export type { SelectItem, SelectProps }
