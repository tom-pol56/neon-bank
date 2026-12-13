/*
 * ListRow — ours, not a shadcn file: one line of a list, as in a history or a list of contacts: a 44 px mark at the start, a title of 16 semibold and a line of 14 under it, and what belongs at the
 * end (an amount). A control of its own (a star) is `action`, beside the row's button, not inside it. A row that
 * opens something is a button over its whole width; one that only shows is not.
 * A title or a detail may take two lines (`titleLines`, `detailLines`): a long name, a note beside a button.
 * Rows sit in a `List`, which draws the hairlines between them.
 */
import type { ComponentProps, ReactNode } from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cn } from "cn"

function List({ className, ...props }: ComponentProps<"ul">) {
  return <ul data-slot="list" className={cn("flex flex-col divide-y divide-line-subtle", className)} {...props} />
}

function ListRow({ lead, title, titleLines = 1, detail, detailLines = 1, end, action, onClick, label, className }: {
  lead?: ReactNode
  title: ReactNode
  /** Lines the title may take: 2 where a long name must be read in full (a recipient). */
  titleLines?: 1 | 2
  detail?: ReactNode
  /** Lines the detail may take before it is cut: 2 where its words matter and the end is wide (a request's note). */
  detailLines?: 1 | 2
  end?: ReactNode
  /** A control of its own after the row (a star): outside the row's button, never inside it. */
  action?: ReactNode
  onClick?: () => void
  /** What a screen reader says for a row that opens, when the visible parts read badly in a row. */
  label?: string
  className?: string
}) {
  const inner = (
    <>
      {lead}
      <span className="flex min-w-0 flex-1 flex-col text-left">
        <span className={cn("text-base font-semibold", titleLines === 2 ? "line-clamp-2 wrap-anywhere" : "truncate")}>{title}</span>
        {detail && <span className={cn("text-sm text-fg-secondary", detailLines === 2 ? "line-clamp-2 wrap-anywhere" : "truncate")}>{detail}</span>}
      </span>
      {end && <span className="shrink-0 text-right">{end}</span>}
    </>
  )
  // With an action beside it the row takes what is left (flex-1), never the whole width, or the action is pushed out.
  const row = cn("flex items-center gap-3 py-2", action ? "min-w-0 flex-1" : "w-full")
  return (
    <li data-slot="list-row" className={cn(action && "flex items-center gap-2", className)}>
      {onClick ? (
        <ButtonPrimitive
          onClick={onClick}
          aria-label={label}
          className={cn(row, action ? "-ml-2" : "-mx-2 w-[calc(100%+1rem)]", "rounded-(--nb-radius-control) px-2 outline-none hover:wash-hover active:wash-pressed focus-visible:focus-ring")}
        >
          {inner}
        </ButtonPrimitive>
      ) : (
        <div className={row}>{inner}</div>
      )}
      {action}
    </li>
  )
}

export { List, ListRow }
