import { useEffect, useRef, useState, type RefObject } from "react"
import type { Show } from "./show"

/** True from the moment a good part of the element has come into view; it stays true. */
export function useSeen<T extends Element>(part = 0.45) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); watch.disconnect() } }, { threshold: part })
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
      void make().then((s) => { if (gone) s?.dispose(); else show = s })
    }, { rootMargin: "100% 0px" })
    watch.observe(near.current)
    return () => { gone = true; watch.disconnect(); show?.dispose() }
  }, [near, make])
}
