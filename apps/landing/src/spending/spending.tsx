/* Spending: the month in stacks of coins. The sums are in the DOM, under the stacks; the hand over a stack lights its sum. */
import { useCallback, useRef, useState, type CSSProperties } from "react"
import { formatMoney } from "@neon/case"
import { useScene, useSeen } from "../page/seen"
import { Lede, Title, turn } from "../page/words"
import { inStacks, MONTH, TOTAL, worthOf } from "./month"

export function Spending({ tall }: { tall: boolean }) {
  const worth = worthOf(tall)
  const [ref, seen] = useSeen<HTMLElement>()
  const canvas = useRef<HTMLCanvasElement>(null)
  const labels = useRef<HTMLUListElement>(null)
  const words = useRef<HTMLDivElement>(null)
  const [pointed, setPointed] = useState(-1)
  useScene(ref, seen, useCallback(async () => {
    const { createStacks } = await import("./stacks")
    if (!canvas.current || !ref.current || !labels.current || !words.current) return null
    return createStacks({
      canvas: canvas.current,
      area: ref.current,
      words: words.current,
      labels: [...labels.current.children] as HTMLElement[],
      stacks: inStacks(worth),
      onPoint: setPointed,
    })
  }, [ref, worth]))

  return (
    <section ref={ref} data-part="spending" data-mood="spending" data-on={seen || undefined}>
      <canvas ref={canvas} aria-hidden />
      <div ref={words} data-say>
        <Title lines={["See where", "it went."]} />
        <Lede>{formatMoney(TOTAL)} in a month, sorted by the bank as you spend. Here a coin is about ${worth}.</Lede>
      </div>
      <ul ref={labels} data-labels data-come style={turn(6)}>
        {MONTH.map(({ name, sum, tone }, i) => (
          <li key={name} data-now={i === pointed || undefined} style={{ "--tone": `var(--nb-color-${tone})` } as CSSProperties}>
            <span>{name}</span>
            <b className="tabular-nums">{formatMoney(sum)}</b>
          </li>
        ))}
      </ul>
    </section>
  )
}
