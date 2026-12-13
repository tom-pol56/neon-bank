/* When a block is near, and when it is seen: its scene is made in the first moment and starts in the second. */
import { useCallback, useEffect, useRef, useState, type RefObject } from "react"
import type { Show } from "./show"

/** True from the moment a good part of the element has come into view; it stays true. */
export function useSeen<T extends Element>(part = 0.45) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setSeen(true)
      watch.disconnect()
    }, { threshold: part })
    watch.observe(ref.current)
    return () => watch.disconnect()
  }, [part])
  return [ref, seen] as const
}

/** Makes a block's scene when the block is a screen away, and takes it down with the page. `make` must not change. */
export function useShow(near: RefObject<Element | null>, make: () => Promise<Show | null>) {
  useEffect(() => {
    if (!near.current) return
    let gone = false
    let show: Show | null = null
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      watch.disconnect()
      void make().then((made) => {
        if (gone) made?.dispose()
        else show = made
      })
    }, { rootMargin: "100% 0px" })
    watch.observe(near.current)
    return () => {
      gone = true
      watch.disconnect()
      show?.dispose()
    }
  }, [near, make])
}

type Scene = Show & { start: () => void }

/** The same for a scene that plays: it starts when the block is seen, or as soon as it is made after that. */
export function useScene(block: RefObject<Element | null>, seen: boolean, make: () => Promise<Scene | null>) {
  const scene = useRef<Scene | null>(null)
  const wanted = useRef(false)
  useShow(block, useCallback(async () => {
    scene.current = await make()
    if (wanted.current) scene.current?.start()
    return scene.current
  }, [make]))
  useEffect(() => {
    if (!seen) return
    wanted.current = true
    scene.current?.start()
  }, [seen])
}
