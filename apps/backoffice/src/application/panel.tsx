/* Two small parts the cards of a case share: a titled card, and the list of what the automatic checks found. */
import type { ReactNode } from "react"
import { Card, CardContent, CardTitle } from "@neon/ui/components/card"
import { InfoIcon } from "@neon/ui/components/icons"
import { StatusMark } from "@neon/ui/components/status-mark"
import type { Finding } from "./checks.ts"

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card as="section" aria-label={title}>
      <CardContent>
        <CardTitle as="h2">{title}</CardTitle>
      </CardContent>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  )
}

/** `name` puts a title before each reason, such as the check's: for a list over the whole case. */
export function FindingList({ list, name }: { list: Finding[]; name?: (finding: Finding) => string }) {
  if (list.length === 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-fg-secondary">
        <StatusMark status="done" />
        The automatic checks found nothing
      </p>
    )
  }
  return (
    <ul className="flex flex-col gap-2">
      {list.map((finding) => (
        <li key={finding.block + finding.text} className="flex items-start gap-2 text-sm">
          {finding.level === "problem" ? <StatusMark status="failed" className="mt-0.5" /> : <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-warning-text" />}
          <span className="min-w-0 wrap-anywhere">
            <span className="sr-only">{finding.level === "problem" ? "Problem: " : "To look into: "}</span>
            {name && <span className="font-semibold">{name(finding)}: </span>}
            {finding.text}
          </span>
        </li>
      ))}
    </ul>
  )
}
