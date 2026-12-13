/** Good enough to catch a slip: the bank finds out by sending a code. */
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
