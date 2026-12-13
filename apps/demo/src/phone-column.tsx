/*
 * The phone's side of the demo: the phone as large as the window lets it be, its controls under it.
 * The phone is a frame of its own document, so its motion, breakpoints and focus are its own.
 */
import { useEffect, useRef, useState } from "react"
import type { PhoneControls } from "@/app"
import { FillRow, PhoneControlsPanel } from "./phone-controls.tsx"

const PHONE = { width: 390, height: 844 }
/** How much the phone may be scaled. */
const LEAST = 0.5
const MOST = 1.25
/** Between the column and the window's edges, and between the phone and its controls, in pixels. */
const EDGE = 16
const GAP = 12

/**
 * Sized as if the page's header were already scrolled away: the column sticks to the top of the window, and there the
 * phone and the first of its controls fill the height. In a window too short even for the smallest phone the column
 * sticks by its bottom instead, so the controls can still be scrolled to.
 */
function fit({ column, firstRow }: { column: number; firstRow: number }) {
  const byHeight = (window.innerHeight - EDGE * 2 - GAP - firstRow) / PHONE.height
  const byWidth = (document.documentElement.clientWidth - EDGE * 2) / PHONE.width
  return {
    scale: Math.min(MOST, byWidth, Math.max(LEAST, byHeight)),
    top: byHeight >= LEAST ? EDGE : Math.min(EDGE, window.innerHeight - column - EDGE),
  }
}

export function PhoneColumn() {
  const [{ scale, top }, setFit] = useState({ scale: 1, top: EDGE })
  const column = useRef<HTMLDivElement>(null)
  const firstRow = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Measured, not guessed: the controls' height depends on the width the phone leaves them.
    const measure = () => setFit(fit({ column: column.current!.offsetHeight, firstRow: firstRow.current!.offsetHeight }))
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(column.current!)
    window.addEventListener("resize", measure)
    return () => {
      watch.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [])

  // The phone hands over its controls on every one of its renders: kept here, they redraw this panel and nothing else.
  const [controls, setControls] = useState<PhoneControls | null>(null)
  useEffect(() => {
    window.neonPhone = setControls
    return () => {
      window.neonPhone = undefined
    }
  }, [])

  return (
    <div ref={column} className="flex flex-col gap-3 xl:sticky" style={{ width: PHONE.width * scale, top }}>
      <div className="shrink-0" style={{ height: PHONE.height * scale }}>
        <iframe
          title="The client's phone"
          src="phone.html"
          width={PHONE.width}
          height={PHONE.height}
          className="origin-top-left rounded-(--nb-radius-block) border-0 shadow-card"
          style={{ transform: `scale(${scale})` }}
        />
      </div>
      <PhoneControlsPanel controls={controls}>
        <FillRow ref={firstRow} controls={controls} />
      </PhoneControlsPanel>
    </div>
  )
}
