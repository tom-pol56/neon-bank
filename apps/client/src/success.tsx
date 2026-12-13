/*
 * Success screen: the big lime check in two grey rings and the
 * scattered dots around it, the title, a white 16 px message and a grey 14 px note, centred; one action.
 * The mark is the kit's ResultMark: a filled centre and two waves in the outcome's colour; success
 * lime with the check, asked again lavender with the «again» arrow, rejected red with a cross.
 */
import type { ReactNode } from "react"
import sparkles from "@/assets/sparkles.svg"
import { ResultMark } from "@neon/ui/components/result-mark"
import { Screen } from "@/screen"

export function SuccessScreen({ title, message, note, children, actions, tone = "success" }: {
  tone?: "success" | "attention" | "failed"
  title: string
  message: string
  note?: ReactNode
  children?: ReactNode
  actions: ReactNode
}) {
  return (
    <Screen actions={actions}>
      <img src={sparkles} alt="" aria-hidden className="success-sparkles pointer-events-none absolute top-3.25 left-6.25 -z-10 h-148 w-83.25 max-w-none" />
      <div className="flex flex-col items-center gap-16 text-center">
        <ResultMark tone={tone} className={tone === "success" ? "success-check" : undefined} />
        <div className="flex flex-col gap-8 px-6">
          <h1 tabIndex={-1} className="text-2xl font-normal outline-none">{title}</h1>
          <p className="text-base font-semibold">{message}</p>
          {note && <p className="text-sm font-semibold text-fg-secondary">{note}</p>}
        </div>
      </div>
      {children}
    </Screen>
  )
}
