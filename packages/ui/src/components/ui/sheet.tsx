/*
 * Sheet — ours, not a shadcn file: the mockups' bottom sheet, on Base
 * UI Dialog. Rounded top, a grabber, a centred title, the text, the content, the actions stacked full width (the
 * primary first). It rises from the bottom of its `container` (the phone's screen; without one, the window) over a
 * dimmed page; Escape, a tap outside and Cancel close it, focus is trapped and returns. Rules section 6: below
 * 640 px a dialog is a sheet; in the client app every pop-up is.
 * A swipe down from the grabber closes it: the sheet follows the finger and closes past a quarter of
 * its height or 80 px, else springs back.
 */
import { useRef, useState, type PointerEvent, type ReactNode } from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"

function Sheet({ open, onOpenChange, title, description, children, actions, container, className }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: ReactNode
  children?: ReactNode
  /** Buttons, stacked full width, the primary first. */
  actions?: ReactNode
  /** Where it opens: the phone's screen in the prototype. */
  container?: HTMLElement | null
  className?: string
}) {
  // Inside a container the sheet is placed in it; alone, it is fixed to the window.
  const place = container ? "absolute" : "fixed"
  // How far the sheet has been pulled down; null when not pulled.
  const [pull, setPull] = useState<number | null>(null)
  const start = useRef(0)
  // The same distance for the release, which may come in the same frame as the last move, before a render.
  const pulled = useRef<number | null>(null)
  const setPulled = (v: number | null) => { pulled.current = v; setPull(v) }
  const popup = useRef<HTMLDivElement>(null)
  const down = (e: PointerEvent<HTMLDivElement>) => {
    start.current = e.clientY
    e.currentTarget.setPointerCapture(e.pointerId)
    setPulled(0)
  }
  const moveTo = (e: PointerEvent<HTMLDivElement>) => {
    if (pulled.current !== null) setPulled(Math.max(0, e.clientY - start.current))
  }
  const up = () => {
    const d = pulled.current
    if (d === null) return
    const far = Math.min(80, (popup.current?.offsetHeight ?? 320) / 4)
    setPulled(null)
    if (d > far) onOpenChange(false)
  }
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal container={container ?? undefined}>
        <DialogPrimitive.Backdrop className={cn(place, "inset-0 z-50 bg-(--nb-overlay) transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0")} />
        <DialogPrimitive.Popup
          ref={popup}
          data-slot="sheet"
          style={pull ? { transform: `translateY(${pull}px)`, transition: "none" } : undefined}
          className={cn(
            place,
            "inset-x-0 bottom-0 z-50 flex max-h-[85%] flex-col gap-4 overflow-y-auto rounded-t-(--nb-radius-block) bg-(--nb-popover-bg) px-(--nb-page-px) pt-3 pb-8 text-fg-primary shadow-popover outline-none",
            "transition-transform duration-200 ease-out data-ending-style:translate-y-full data-starting-style:translate-y-full",
            className
          )}
        >
          {/* The grabber with room to grab it: a 24 px band, touch-action none so the page does not scroll instead. */}
          <div aria-hidden onPointerDown={down} onPointerMove={moveTo} onPointerUp={up} onPointerCancel={up} className="-mx-(--nb-page-px) -mt-3 flex h-6 cursor-grab touch-none items-center justify-center">
            <span className="h-1 w-10 rounded-full bg-line-input" />
          </div>
          <DialogPrimitive.Title className="text-center text-xl font-semibold">{title}</DialogPrimitive.Title>
          {description && <DialogPrimitive.Description className="text-base">{description}</DialogPrimitive.Description>}
          {children}
          {actions && <div className="flex flex-col gap-3 pt-2">{actions}</div>}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export { Sheet }
