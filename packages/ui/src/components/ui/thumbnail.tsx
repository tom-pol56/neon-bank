/*
 * Thumbnail — a small picture that opens the Viewer when pressed: growing in place would move the card
 * and could not page. Ours, on Base UI Button: one tab stop, the label names the picture.
 */
import type { ReactNode } from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cn } from "cn"

function Thumbnail({ label, onOpen, children, className }: {
  label: string
  onOpen: () => void
  children: ReactNode
  /** The size is the screen's. */
  className?: string
}) {
  return (
    <ButtonPrimitive
      data-slot="thumbnail"
      aria-label={`Open ${label}`}
      aria-haspopup="dialog"
      onClick={onOpen}
      className={cn(
        "relative block min-w-0 cursor-zoom-in overflow-hidden rounded-(--nb-field-radius) outline-none focus-visible:focus-ring",
        // A wash of its own layer: a background would lie under the picture.
        "after:absolute after:inset-0 hover:after:wash-hover active:after:wash-pressed",
        className
      )}
    >
      {children}
    </ButtonPrimitive>
  )
}

export { Thumbnail }
