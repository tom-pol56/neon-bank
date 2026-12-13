/*
 * What the scanner sees: the mockup's photo (table, cherries, envelope) with our specimen card in the place of the
 * template, and the focusing of the mockup's prototype, read from its interactions:
 *   0.8 s out of the frame → 1.6 s ease-out into it, the frame turns lime → 1.6 s «Analyzing…» → the photo takes itself.
 * The geometry is the mockup's: a 390 × 844 stage, the frame 342 × 226 at 24, 308; the photo 693 wide, then 457.
 * It lives in scanner.css, because it is a picture, not layout.
 */
import type { DocType } from "@neon/case"
import scene from "@/assets/scanner-scene.webp"
import { CARD, DocumentCard } from "@/kyc/document-card"

export type ScanPhase = "searching" | "focusing" | "analyzing" | "captured"
export const SCAN_MS = { searching: 800, focusing: 1600, analyzing: 1600, captured: 420 }

/** Decoded ahead, so the first frame of the scanner is not empty. */
export function preloadScene() {
  new Image().src = scene
}

type Card = { side: "front" | "back"; type: DocType | null }

/** The turn is round the middle of the card itself: its own box also holds the glint waiting outside. */
const AXIS = { transformOrigin: `${CARD.width / 2}px ${CARD.height / 2}px` }

/** The table with the card, in the photo's own 990 × 1872 units. */
function Table({ side, type, flip }: Card & { flip?: boolean }) {
  return (
    <>
      <image href={scene} width="990" height="1872" />
      <g transform={`translate(514.25 936.75) rotate(1.99) translate(${-CARD.width / 2} ${-CARD.height / 2})`}>
        {flip && (
          <g className="scan-turn-out" style={AXIS}>
            <DocumentCard side="front" type={type} />
          </g>
        )}
        <g className={flip ? "scan-turn-in" : undefined} style={flip ? AXIS : undefined}>
          <DocumentCard side={side} type={type} />
        </g>
      </g>
    </>
  )
}

export function ScannerScene({ phase, side, type, status }: Card & { phase: ScanPhase; status: string }) {
  const table = (
    <svg className="scan-photo" viewBox="0 0 990 1872" aria-hidden>
      <Table side={side} type={type} flip={side === "back"} />
    </svg>
  )
  return (
    <div className="scan" data-phase={phase}>
      <img src={scene} alt="" className="scan-far" />
      <div className="scan-stage">
        <div className="scan-around">{table}</div>
        <div className="scan-window">
          <div className="scan-lens">{table}</div>
          <div className="scan-soft">{table}</div>
        </div>
        <div className="scan-frame" data-found={phase !== "searching" || undefined}>
          <span className="scan-beam" />
        </div>
        <p role="status" className="scan-status text-sm text-fg-secondary">
          {status}
          <span aria-hidden className="scan-status-ring" />
        </p>
      </div>
      <div className="scan-flash" />
    </div>
  )
}

/** The photo that was taken: exactly what the frame held. */
export function DocumentShot({ side, type, blurred }: Card & { blurred?: boolean }) {
  return (
    <svg
      className="scan-shot"
      data-blurred={blurred || undefined}
      viewBox="151.6 685 743 491"
      role="img"
      aria-label={`Photo of the ${side} side of a specimen document`}
    >
      <Table side={side} type={type} />
    </svg>
  )
}
