/* Opening an account: the app's specimen ID is read, turned over, read again; then the visitor may turn it. */
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { CARD, DocumentCard } from "@/kyc/document-card"
import { useSeen } from "../page/seen"
import { Lede, Title } from "../page/words"
import { turner, type Scan } from "./turner"

const BOX = `0 0 ${CARD.width} ${CARD.height}`
/** The card's thickness: the same outline, a few times through, in pixels from its middle. */
const LAYERS = [-3, -2, -1, 0, 1, 2, 3]

export function Opening() {
  const [ref, seen] = useSeen<HTMLElement>()
  const card = useRef<HTMLDivElement>(null)
  const hand = useRef<ReturnType<typeof turner> | null>(null)
  const [scan, setScan] = useState<Scan>(0)
  useEffect(() => {
    hand.current = turner(card.current!, ref.current!, setScan)
    return () => {
      hand.current?.dispose()
      hand.current = null
    }
  }, [ref])
  useEffect(() => {
    if (seen) hand.current?.start()
  }, [seen])

  return (
    <section ref={ref} data-part="opening" data-mood="opening" data-on={seen || undefined}>
      <div data-scanner data-scan={scan || undefined}>
        <div data-hold>
          <div ref={card} data-id role="button" tabIndex={0} aria-label="A specimen ID card. Turn it over">
            {LAYERS.map((z) => (
              <i key={z} style={{ "--z": z } as CSSProperties} />
            ))}
            <div data-side="front"><svg viewBox={BOX} aria-hidden><DocumentCard side="front" type="id-card" /></svg></div>
            <div data-side="back"><svg viewBox={BOX} aria-hidden><DocumentCard side="back" type="id-card" /></svg></div>
          </div>
        </div>
        <i data-frame aria-hidden><b /><b /><b /><b /></i>
        <i data-beam key={scan} aria-hidden />
      </div>
      <div data-say>
        <Title lines={["Hold still.", "That’s it."]} />
        <Lede>An ID, a selfie and your address: about five minutes. The scanner takes the photos by itself, both sides.</Lede>
      </div>
    </section>
  )
}
