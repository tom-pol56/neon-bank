/*
 * What the demo's two pages share, on the outer page's window. The phone is a frame of its own document, on the same
 * origin: it reaches for the store there, and hands back its prototype controls, since an embedded phone has no panel.
 */
import type { Store } from "@neon/case"
import type { PhoneControls } from "@/app"

declare global {
  interface Window {
    neonStore?: Store
    neonPhone?: (controls: PhoneControls) => void
  }
}
