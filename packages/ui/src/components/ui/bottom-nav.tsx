/*
 * BottomNav — ours, not a shadcn file: the mockups' bottom bar, icons only, the current one
 * lime, the rest in secondary grey. Only places that exist are in it (the mockups' scan and profile have no screen).
 * Icons only, as drawn: each item names itself to a screen reader and marks the current page with `aria-current`.
 */
import type { ReactNode } from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cn } from "cn"

type NavItem = { id: string; label: string; icon: ReactNode }

function BottomNav({ items, current, onSelect, className }: {
  items: NavItem[]
  current: string | null
  onSelect: (id: string) => void
  className?: string
}) {
  return (
    <nav aria-label="Main" data-slot="bottom-nav" className={cn("flex h-14 shrink-0 items-center justify-around border-t border-line-subtle bg-surface-page px-(--nb-page-px)", className)}>
      {items.map((item) => (
        <ButtonPrimitive
          key={item.id}
          aria-label={item.label}
          aria-current={item.id === current ? "page" : undefined}
          onClick={() => onSelect(item.id)}
          className={cn(
            "flex size-11 items-center justify-center rounded-full outline-none focus-visible:focus-ring hover:wash-hover",
            item.id === current ? "text-brand-strong" : "text-fg-secondary"
          )}
        >
          <span className="[&_svg]:size-6">{item.icon}</span>
        </ButtonPrimitive>
      ))}
    </nav>
  )
}

export { BottomNav }
export type { NavItem }
