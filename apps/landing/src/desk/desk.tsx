/* The other side: the operator's dark screen, and the loupe that shows it in daylight. */
import { useEffect, useRef, useState } from "react"
import { Badge } from "@neon/ui/components/badge"
import { useSeen } from "../page/seen"
import { Lede, Title } from "../page/words"
import deskDark from "./desk-dark.webp"
import deskLight from "./desk-light.webp"
import { loupe, type Stop } from "./loupe"

/** Where the typed data and the documents part, on the two pictures of the operator's screen. */
const STOPS: Stop[] = [
  { x: 0.316, y: 0.306, word: "Typed Jon, the document says Jonathan" },
  { x: 0.316, y: 0.36, word: "A middle name was left out" },
  { x: 0.322, y: 0.481, word: "The day and the month are swapped" },
  { x: 0.806, y: 0.589, word: "8 or 18 Example Road?" },
]

export function Desk({ tall }: { tall: boolean }) {
  const [ref, seen] = useSeen<HTMLElement>()
  const view = useRef<HTMLDivElement>(null)
  const glass = useRef<HTMLDivElement>(null)
  const picture = useRef<HTMLImageElement>(null)
  const way = useRef<ReturnType<typeof loupe> | null>(null)
  const [stop, setStop] = useState(-1)
  useEffect(() => {
    way.current = loupe({
      area: ref.current!,
      view: view.current!,
      glass: glass.current!,
      picture: picture.current!,
      stops: STOPS,
      zoom: tall ? 1.15 : 1.5,
      slides: tall,
      onStop: setStop,
    })
    return () => {
      way.current?.dispose()
      way.current = null
    }
  }, [ref, tall])
  useEffect(() => {
    if (seen) way.current?.start()
  }, [seen])

  return (
    <section ref={ref} data-part="desk" data-mood="desk" data-on={seen || undefined}>
      <div data-say>
        <Title lines={["Someone", "really looks."]} />
        <Lede>On the other side of the app sits a person. They see what you typed beside what your documents say.</Lede>
      </div>
      <div data-window>
        <div ref={view} data-view>
          <img src={deskDark} alt="The back-office: an application with the ID, the face check and the proof of address" draggable={false} />
          <div ref={glass} data-glass aria-hidden>
            <div><img ref={picture} src={deskLight} alt="" draggable={false} /></div>
            {/* On the way to the next stop the last words fade, they do not change. */}
            <p data-now={stop >= 0 || undefined}><Badge variant="error">{STOPS[Math.max(0, stop)].word}</Badge></p>
          </div>
        </div>
      </div>
    </section>
  )
}
