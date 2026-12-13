/*
 * Under the phone: the client's prototype controls, so nobody has to type every field. Three rows, each one thing.
 * Until the phone has loaded they wait disabled.
 */
import type { ReactNode, Ref } from "react"
import { Button } from "@neon/ui/components/button"
import { Switch } from "@neon/ui/components/switch"
import type { JumpTarget, PhoneControls } from "@/app"

type Props = { controls: PhoneControls | null }

const JUMPS: { to: JumpTarget; label: string }[] = [
  { to: "welcome", label: "Welcome" },
  { to: "summary", label: "Check Your Details" },
]

/** `children`: the first row, which the phone leaves room for in the window. */
export function PhoneControlsPanel({ controls, children }: Props & { children: ReactNode }) {
  return (
    <div role="group" aria-label="The phone's prototype controls" data-density="s" className="flex w-full flex-col divide-y divide-line-subtle rounded-(--nb-radius-block) bg-surface-card shadow-card">
      {children}
      <div className="flex items-center justify-between gap-3 px-3 py-2.5">
        <label htmlFor="auto-fill" className="flex min-w-0 flex-col text-sm">
          <span className="font-semibold">Auto-fill</span>
          <span className="text-xs text-fg-secondary">Every screen fills itself with synthetic data</span>
        </label>
        <Switch id="auto-fill" checked={controls?.auto ?? false} disabled={!controls} onCheckedChange={(on) => controls?.setAuto(on)} />
      </div>
      <div className="flex flex-col gap-1.5 px-3 py-2.5">
        <span id="jump-to" className="text-xs font-semibold text-fg-secondary">Jump to</span>
        <div role="group" aria-labelledby="jump-to" className="flex flex-wrap gap-2">
          {JUMPS.map(({ to, label }) => (
            <Button key={to} variant="secondary" className="grow" disabled={!controls} onClick={() => controls?.jump(to)}>
              {label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}

export function FillRow({ ref, controls }: Props & { ref: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} data-fill-row className="px-3 py-2.5">
      <Button block variant="secondary" disabled={!controls?.fill} onClick={() => controls?.fill?.()}>
        Fill This Screen
      </Button>
    </div>
  )
}
