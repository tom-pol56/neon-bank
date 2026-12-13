/* What the page itself needs to know of the scenes. Without three here: the page must not wait for it. */

/** A block's scene, to be taken down with the page. */
export type Show = { dispose: () => void }

export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
export const ease = (t: number) => t * t * (3 - 2 * t)
