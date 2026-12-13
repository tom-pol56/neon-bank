/*
 * ChoiceGroup / ChoiceCard — one option out of several, drawn as an option card: a field-filled card with a quiet edge, an optional 40 px icon, a title and a line under it, and a
 * round mark at the top right — an empty ring, or a lime disc with a check once chosen, when the card's edge turns
 * lime too. Base UI RadioGroup and Radio underneath, so arrow keys move the choice and it is announced as a radio.
 * Ours, not a shadcn file. The empty ring is the control edge (3:1), as the checkbox's.
 */
import type { ReactNode } from "react"
import { Radio } from "@base-ui/react/radio"
import { RadioGroup } from "@base-ui/react/radio-group"
import { cn } from "cn"
import { CheckIcon } from "./icons"

function ChoiceGroup({ className, ...props }: RadioGroup.Props) {
  return <RadioGroup data-slot="choice-group" className={cn("flex flex-col gap-(--nb-stack-gap)", className)} {...props} />
}

function ChoiceCard({ value, icon, title, description, disabled, className }: {
  value: string
  icon?: ReactNode
  title: string
  description?: string
  disabled?: boolean
  className?: string
}) {
  return (
    <Radio.Root
      value={value}
      disabled={disabled}
      data-slot="choice-card"
      className={cn(
        "group/choice relative flex w-full flex-col gap-2 p-(--nb-option-p) text-left outline-none transition-colors",
        "rounded-(--nb-field-radius) border-(length:--nb-field-border-width) border-(color:--nb-field-border) bg-(--nb-field-bg)",
        "hover:wash-hover active:wash-pressed data-disabled:bg-none focus-visible:focus-ring data-checked:border-(color:--nb-choice-border-checked)",
        "data-disabled:cursor-not-allowed data-disabled:text-fg-disabled",
        className
      )}
    >
      {icon && <span aria-hidden className="flex text-fg-primary [&_svg]:size-(--nb-option-icon)">{icon}</span>}
      <span className="flex flex-col pr-6">
        <span className="text-(length:--nb-field-text) leading-6 font-semibold">{title}</span>
        {description && <span className="text-sm text-fg-secondary">{description}</span>}
      </span>
      <span aria-hidden className="absolute top-(--nb-option-p) right-(--nb-option-p) flex size-4 items-center justify-center rounded-full ring-1 ring-(--nb-choice-mark-border) ring-inset group-data-checked/choice:bg-(--nb-checkbox-checked) group-data-checked/choice:text-(color:--nb-checkbox-mark) group-data-checked/choice:ring-0">
        <CheckIcon className="hidden size-4 group-data-checked/choice:block" />
      </span>
    </Radio.Root>
  )
}

export { ChoiceCard, ChoiceGroup }
