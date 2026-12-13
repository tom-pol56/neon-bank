/*
 * TaskCard — one part of a multi-part task, as on the verification's and the personal data's hubs: a field-filled card with a quiet edge, a 40 px icon, a title and a line under
 * it, a round mark at the top right, and the card's action at the bottom. Done: the edge and the mark turn lime and
 * the action becomes secondary («Retake», «Edit»). Ours, not a shadcn file. Not a button itself: the action inside
 * is, so the card reads as a group with a status; its hit area is stretched over the whole card (index.css), so a
 * click anywhere on the card works, like on an option card, with one tab stop.
 */
import type { ReactNode } from "react"
import { cn } from "cn"
import { StatusMark } from "./status-mark"

function TaskCard({ icon, title, description, done, action, className }: {
  icon: ReactNode
  title: string
  description: string
  done: boolean
  /** The card's button. */
  action: ReactNode
  className?: string
}) {
  return (
    <section
      data-slot="task-card"
      data-done={done || undefined}
      aria-label={`${title}${done ? ", done" : ""}`}
      className={cn(
        "relative flex cursor-pointer flex-col gap-(--nb-option-p) p-(--nb-option-p) transition-colors",
        "hover:wash-hover has-[[data-slot=button]:active]:wash-pressed",
        "rounded-(--nb-field-radius) border-(length:--nb-field-border-width) border-(color:--nb-field-border) bg-(--nb-field-bg)",
        "data-done:border-(color:--nb-choice-border-checked)",
        className
      )}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <span aria-hidden className="flex text-fg-primary [&_svg]:size-(--nb-option-icon)">{icon}</span>
          <StatusMark status={done ? "done" : "pending"} />
        </div>
        <div className="flex flex-col">
          <h2 className="text-(length:--nb-field-text) leading-6 font-semibold">{title}</h2>
          <p className="text-sm text-fg-secondary">{description}</p>
        </div>
      </div>
      {action}
    </section>
  )
}

export { TaskCard }
