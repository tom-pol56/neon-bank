/*
 * Screen layout of the client app, measured from the mockups:
 *   - a 72 px top bar with the back button (a 24 px ring, 44 px to tap) and an optional action on the right («Skip»);
 *   - the content: 32 px under the bar, screen padding at the sides, 16 px between blocks; the title is the regular
 *     24/36 heading;
 *   - the actions pinned to the bottom over a fade into the page, 16 px apart, 24 px from the bottom edge.
 *   - the bank: `lead` in place of Back (the greeting on Home) and a `tight` top for Home.
 *   - a fixed screen: the actions stick to the bottom of the scroll container, so it keeps their
 *     height as scroll padding, and a field reached by Tab scrolls above them, not under them.
 * Layout only; every control inside comes from the kit.
 */
import { useEffect, useRef, type ReactNode } from "react"
import { ArrowBackIcon } from "@neon/ui/components/icons"
import { RoundButton } from "@neon/ui/components/round-button"
import { markBack, useEnterDirection, useScreenStart } from "@/screen-start"

export function Screen({ onBack, lead, tight = false, aside, title, barTitle, lede, children, actions, className }: {
  onBack?: () => void
  /** What stands at the left of the top bar instead of Back: the greeting on the bank's Home. */
  lead?: ReactNode
  /** 12 px under the bar instead of 32: Home, where the card follows the greeting. */
  tight?: boolean
  /** Action at the right of the top bar, e.g. «Skip». */
  aside?: ReactNode
  title?: string
  /** The title small and centred in the top bar: the screens of sending money. */
  barTitle?: string
  lede?: ReactNode
  children?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  const root = useScreenStart<HTMLDivElement>()
  const enter = useEnterDirection()
  const footer = useRef<HTMLElement>(null)
  const hasActions = Boolean(actions)
  useEffect(() => {
    const scroller = root.current?.parentElement
    const actions = footer.current
    if (!scroller || !actions) return
    const keep = () => scroller.style.setProperty("scroll-padding-bottom", `${actions.offsetHeight}px`)
    keep()
    const watch = new ResizeObserver(keep)
    watch.observe(actions)
    return () => { watch.disconnect(); scroller.style.removeProperty("scroll-padding-bottom") }
  }, [hasActions, root])
  return (
    <div ref={root} data-enter={enter} className="relative isolate flex flex-1 flex-col">
      <div className="relative flex h-18 shrink-0 items-center justify-between px-(--nb-page-px)">
        {barTitle && (
          <h1 tabIndex={-1} className="pointer-events-none absolute inset-x-16 truncate text-center text-base font-semibold outline-none">{barTitle}</h1>
        )}
        {onBack ? (
          <RoundButton label="Back" onClick={() => { markBack(); onBack() }}>
            <ArrowBackIcon />
          </RoundButton>
        ) : (
          (lead ?? <span />)
        )}
        {aside}
      </div>
      <div data-content className={`flex flex-1 flex-col gap-4 px-(--nb-page-px) ${tight || barTitle ? "pt-3" : "pt-8"} pb-4 ${className ?? ""}`}>
        {(title || lede) && (
          <header className="flex flex-col gap-4">
            {title && <h1 tabIndex={-1} className="text-2xl font-normal outline-none">{title}</h1>}
            {lede && <div className="text-base">{lede}</div>}
          </header>
        )}
        {children}
      </div>
      {actions && (
        <footer ref={footer} className="sticky bottom-0 flex flex-col gap-4 bg-linear-to-b from-transparent to-surface-page to-75% px-(--nb-page-px) pt-4 pb-6">
          {actions}
        </footer>
      )}
    </div>
  )
}
