/* The words of the blocks and how they come in: a title rises out of its lines, the rest follows in its turn. */
import type { CSSProperties, ReactNode } from "react"

/** The order in which the parts of a block come in (words.css). */
export const turn = (i: number) => ({ "--turn": i }) as CSSProperties

/** Read as one sentence: the lines are only how it is set. */
export function Title({ as: Tag = "h2", lines }: { as?: "h1" | "h2"; lines: string[] }) {
  return (
    <Tag aria-label={lines.join(" ")}>
      {lines.map((line, i) => (
        <span key={line} data-line-up aria-hidden>
          <span style={turn(i)}>{line}</span>
        </span>
      ))}
    </Tag>
  )
}

export function Lede({ children, at = 2 }: { children: ReactNode; at?: number }) {
  return (
    <p data-lede data-come style={turn(at)} className="text-fg-secondary">
      {children}
    </p>
  )
}
