/*
 * Where the coins hang beside the phone, and how each is turned to the eye. One unit is a third of the phone's width,
 * the origin is the middle of its glass (its half is 1.5 × 3.25), z goes to the eye.
 */
export type Place = {
  code: string
  neon: boolean
  radius: number
  at: [number, number, number]
  tilt: [number, number, number]
}

export const WIDE: Place[] = [
  { code: "EUR", neon: false, radius: 0.96, at: [-2.2, 0.5, 1.4], tilt: [0.1, 0.5, 0.16] },
  { code: "USD", neon: true, radius: 0.88, at: [2.0, -2.0, 1.4], tilt: [-0.16, -0.42, -0.14] },
  { code: "GBP", neon: true, radius: 0.82, at: [2.3, 1.95, -1.5], tilt: [0.22, -0.5, 0.2] },
  { code: "JPY", neon: false, radius: 0.76, at: [-2.1, -2.6, 0.9], tilt: [-0.3, 0.35, -0.22] },
  { code: "UAH", neon: true, radius: 0.72, at: [-2.4, 3.0, -1.4], tilt: [0.3, 0.45, -0.16] },
  { code: "INR", neon: false, radius: 0.68, at: [2.9, -0.1, -0.9], tilt: [0.05, -0.75, 0.1] },
]

/** For a narrow page: smaller and closer to the phone, off the edges. */
export const NARROW: Place[] = [
  { ...WIDE[0], radius: 0.84, at: [-1.7, -0.45, 1.3] },
  { ...WIDE[1], radius: 0.8, at: [1.5, -1.9, 1.3] },
  { ...WIDE[2], radius: 0.74, at: [1.75, 1.9, -1.3] },
  { ...WIDE[3], radius: 0.7, at: [-1.6, -2.5, 0.9] },
  { ...WIDE[4], radius: 0.62, at: [-1.75, 3.2, -1.2] },
  { ...WIDE[5], radius: 0.62, at: [1.9, 0.1, -1] },
]
