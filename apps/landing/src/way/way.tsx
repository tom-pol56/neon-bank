/* The way in: the title and the button inside the neon ring, the rest of the links under it. */
import { useCallback, useRef } from "react"
import { buttonVariants } from "@neon/ui/components/button"
import { CASE, CODE, DEMO, LINKEDIN } from "../page/links"
import { useScene, useSeen } from "../page/seen"
import { Lede, Title, turn } from "../page/words"

export function Way() {
  const [ref, seen] = useSeen<HTMLElement>()
  const canvas = useRef<HTMLCanvasElement>(null)
  useScene(ref, seen, useCallback(async () => {
    const { createRing } = await import("./ring")
    return canvas.current && ref.current && createRing({ canvas: canvas.current, area: ref.current })
  }, [ref]))

  return (
    <section ref={ref} data-part="way" data-mood="way" data-on={seen || undefined}>
      <div data-ring>
        <canvas ref={canvas} aria-hidden />
        <Title lines={["Come in."]} />
        <a href={DEMO} data-come style={turn(2)} className={buttonVariants()}>Open the Demo</a>
      </div>
      <Lede at={3}>The client’s phone and the bank’s desk, side by side, live.</Lede>
      <footer data-foot data-come style={turn(5)}>
        <nav aria-label="About the project">
          <a href={CASE}>Case Study</a>
          <a href={CODE}>Code</a>
          <a href={LINKEDIN}>LinkedIn</a>
        </nav>
        <p className="text-sm text-fg-secondary">NEON BANK is a concept. Every person, document and sum here is invented.</p>
      </footer>
    </section>
  )
}
