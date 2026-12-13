/*
 * Viewer — pictures shown large, one at a time, over the page; several in one block are paged. Ours, on Base UI Dialog: focus is trapped while open and returns to the
 * thumbnail; Escape closes; ← and → page, as the buttons at the sides; «2 of 6» says where you are.
 * Zoom (+ and −, keys + − 0) in steps of ZOOMS and a quarter turn (key r): a photographed
 * document lies sideways and its small print needs a closer look. Both start afresh on every picture.
 * A picture fills the frame and keeps its proportions (an svg's viewBox letterboxes itself). The frame is measured,
 * so the zoomed picture can be scrolled: a spacer as large as the zoomed frame, the picture centred on it, turned.
 * At 100 % the frame does not scroll at all: the picture fits it, and a scrollbar appears only zoomed.
 */
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"
import { surroundingsOf, type Surroundings } from "../../lib/surroundings"
import { Button } from "./button"
import { ArrowBackIcon, CloseIcon, MinusIcon, PlusIcon, RotateIcon } from "./icons"

type ViewerItem = { label: string; picture: ReactNode }

const ZOOMS = [1, 1.5, 2, 3]

function Viewer({ items, index, onIndexChange }: {
  items: ViewerItem[]
  /** The picture shown, or null while closed. */
  index: number | null
  onIndexChange: (index: number | null) => void
}) {
  const open = index !== null
  // Measured afresh at each opening, as Dialog does: the theme and density of the place it was opened from.
  const [around, setAround] = useState<Surroundings | null>(null)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setAround(null)
  }
  const measure = useCallback((el: HTMLSpanElement | null) => {
    if (el) setAround(surroundingsOf(el))
  }, [])

  // How the picture is shown: a step of ZOOMS and quarter turns; another picture starts at 1 and upright.
  const [view, setView] = useState({ at: index, step: 0, turns: 0 })
  if (view.at !== index) setView({ at: index, step: 0, turns: 0 })
  const zoom = ZOOMS[view.step]!
  const sideways = view.turns % 2 === 1
  const zoomTo = (step: number) => setView((v) => ({ ...v, step: Math.min(Math.max(step, 0), ZOOMS.length - 1) }))
  const turn = () => setView((v) => ({ ...v, turns: (v.turns + 1) % 4 }))

  // The frame's size, so the spacer and the turned picture can be sized from it.
  const [frame, setFrame] = useState<HTMLDivElement | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    if (!frame) return
    const observer = new ResizeObserver(() => setSize({ width: frame.clientWidth, height: frame.clientHeight }))
    observer.observe(frame)
    return () => observer.disconnect()
  }, [frame])

  // A button pressed to its end is disabled under the focus (Zoom in at 300 %, Next on the last): the focus would fall
  // out of the dialog and the keys stop working. It goes back to the dialog itself, a frame later: the browser lets go
  // of a disabled button only after React has painted it.
  const popup = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (index === null) return
    const frame = requestAnimationFrame(() => {
      // Chrome keeps a disabled button as the active element, but no key reaches it.
      const box = popup.current, at = document.activeElement
      if (box && (!box.contains(at) || (at instanceof HTMLButtonElement && at.disabled))) box.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [index, view])

  const item = index === null ? undefined : items[index]
  const last = items.length - 1
  const go = (to: number) => index !== null && to >= 0 && to <= last && onIndexChange(to)

  function keys(event: KeyboardEvent) {
    if (index === null) return
    if (event.key === "ArrowLeft") go(index - 1)
    else if (event.key === "ArrowRight") go(index + 1)
    else if (event.key === "+" || event.key === "=") zoomTo(view.step + 1)
    else if (event.key === "-") zoomTo(view.step - 1)
    else if (event.key === "0") zoomTo(0)
    else if (event.key === "r" || event.key === "R") turn()
    else return
    event.preventDefault()
  }

  // Geometry measured from the frame, not values of the design: the zoomed frame, and the picture laid out across
  // it before a quarter turn so that, turned, it covers it.
  const spread = { width: size.width * zoom, height: size.height * zoom }
  const laid = sideways ? { width: spread.height, height: spread.width } : spread

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onIndexChange(null)}>
      {open && around === null && <span ref={measure} hidden />}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop {...around} className="fixed inset-0 z-50 bg-(--nb-overlay) transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <DialogPrimitive.Viewport {...around} className="fixed inset-0 z-50 flex p-(--nb-page-px)">
          <DialogPrimitive.Popup
            ref={popup}
            data-slot="viewer"
            onKeyDown={keys}
            className={cn(
              "flex min-h-0 w-full flex-col gap-3 rounded-(--nb-radius-block) bg-(--nb-popover-bg) p-(--nb-block-p) text-fg-primary shadow-popover outline-none",
              "transition-[opacity,scale] duration-150 data-ending-style:scale-98 data-ending-style:opacity-0 data-starting-style:scale-98 data-starting-style:opacity-0"
            )}
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <DialogPrimitive.Title className="min-w-0 flex-1 truncate text-base font-semibold">{item?.label}</DialogPrimitive.Title>
              {items.length > 1 && index !== null && (
                <span className="text-sm text-fg-secondary tabular-nums">
                  {index + 1} of {items.length}
                </span>
              )}
              <div role="group" aria-label="View" className="flex items-center gap-1 max-sm:order-last max-sm:w-full">
                <Button variant="ghost" size="icon" aria-label="Zoom out" disabled={view.step === 0} onClick={() => zoomTo(view.step - 1)}>
                  <MinusIcon className="size-6" />
                </Button>
                <span aria-live="polite" className="min-w-12 text-center text-sm text-fg-secondary tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <Button variant="ghost" size="icon" aria-label="Zoom in" disabled={view.step === ZOOMS.length - 1} onClick={() => zoomTo(view.step + 1)}>
                  <PlusIcon className="size-6" />
                </Button>
                <Button variant="ghost" size="icon" aria-label="Turn a quarter clockwise" onClick={turn}>
                  <RotateIcon className="size-6" />
                </Button>
              </div>
              <DialogPrimitive.Close render={<Button variant="ghost" size="icon" aria-label="Close" />}>
                <CloseIcon className="size-6" />
              </DialogPrimitive.Close>
            </div>
            {/* The arrows stand at the sides of the picture from 640 up; on a phone they would cover it, so they go under it. */}
            <div className="relative flex min-h-0 flex-1 flex-col gap-3">
              <div className="flex min-h-0 flex-1 rounded-(--nb-field-radius) bg-surface-inset p-2">
                {/* At 100 % nothing scrolls: a spacer the frame's own size, under a scrollbar, would make the scrollbar
                    narrow the frame, the frame shrink the spacer and the scrollbar go, again and again (the
                    picture jumped). The spacer then simply fills the frame; only a zoomed picture scrolls. */}
                <div ref={setFrame} data-zoom={zoom} data-turns={view.turns} className={cn("relative min-h-0 flex-1", zoom === 1 ? "overflow-hidden" : "overflow-auto")}>
                  <div className={cn("relative", zoom === 1 && "size-full")} style={zoom === 1 ? undefined : spread}>
                    <div
                      className={cn("absolute top-1/2 left-1/2 flex items-center justify-center [&_svg[data-slot=specimen]]:size-full", zoom === 1 && !sideways && "size-full")}
                      style={{ ...(zoom === 1 && !sideways ? {} : laid), transform:`translate(-50%, -50%) rotate(${view.turns * 90}deg)` }}
                    >
                      {item?.picture}
                    </div>
                  </div>
                </div>
              </div>
              {items.length > 1 && index !== null && (
                <div className="flex justify-between sm:contents">
                  <Button variant="secondary" size="icon" aria-label="Previous picture" disabled={index === 0} onClick={() => go(index - 1)} className="sm:absolute sm:top-1/2 sm:left-2 sm:-translate-y-1/2">
                    <ArrowBackIcon className="size-6" />
                  </Button>
                  <Button variant="secondary" size="icon" aria-label="Next picture" disabled={index === last} onClick={() => go(index + 1)} className="sm:absolute sm:top-1/2 sm:right-2 sm:-translate-y-1/2">
                    <ArrowBackIcon className="size-6 rotate-180" />
                  </Button>
                </div>
              )}
            </div>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Viewport>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export { Viewer }
export type { ViewerItem }
