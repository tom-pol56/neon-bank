/*
 * ActionTile — ours, not a shadcn file: the mockups' round actions on Home, a 40 px circle
 * on one of the four gradients of the colours page, a 24 px dark icon, the label under it. The whole tile is the
 * button (a 64 px wide target, not the circle alone). Disabled: the circle turns the one disabled grey with a grey
 * icon, never a faded gradient (rules 3); why it is disabled is said next to the row, by the screen.
 */
import type { ReactNode } from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cn } from "cn"

// Whole class names, so Tailwind sees them. The angle follows the mockups: light from the top left.
const TONES = {
  add: "from-tile-add-from to-tile-add-to",
  send: "from-tile-send-from to-tile-send-to",
  request: "from-tile-request-from to-tile-request-to",
} as const

function ActionTile({ tone, label, icon, disabled, onClick, className }: {
  tone: keyof typeof TONES
  label: string
  icon: ReactNode
  disabled?: boolean
  onClick?: () => void
  className?: string
}) {
  return (
    <ButtonPrimitive
      data-slot="action-tile"
      data-tone={tone}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "group/tile flex min-w-16 flex-col items-center gap-2 whitespace-nowrap rounded-(--nb-radius-control) py-1 text-sm text-fg-secondary outline-none",
        "focus-visible:focus-ring disabled:text-fg-disabled",
        className
      )}
    >
      <span
        aria-hidden
        className={cn(
          "relative flex size-10 items-center justify-center rounded-full bg-linear-135 text-tile-ink",
          TONES[tone],
          "group-disabled/tile:bg-action-disabled group-disabled/tile:bg-none group-disabled/tile:text-fg-disabled"
        )}
      >
        {/* Hover and pressed: the shared washes, on a layer of their own, since the gradient is the fill. */}
        <span className="absolute inset-0 rounded-full group-hover/tile:bg-state-fill-hover group-active/tile:bg-state-fill-pressed group-disabled/tile:bg-transparent" />
        <span className="relative [&_svg]:size-6">{icon}</span>
      </span>
      {label}
    </ButtonPrimitive>
  )
}

export { ActionTile }
